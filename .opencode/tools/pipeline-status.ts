import { tool } from "@opencode-ai/plugin"
import path from "path"

/**
 * Retorna o estado atual do pipeline baseando-se em artefatos presentes no
 * filesystem. Usado pelo orquestrador para decidir a próxima fase e pelos
 * agentes para validar suas pré-condições.
 */
export default tool({
  description:
    "Consulta em que fase do pipeline agêntico o projeto está, baseando-se em artefatos presentes. Retorna a fase atual, a próxima fase sugerida e quais gates foram atendidos.",
  args: {
    verbose: tool.schema
      .boolean()
      .default(false)
      .describe("Se true, retorna também paths dos artefatos encontrados"),
  },
  async execute(args, context) {
    const worktree = context.worktree

    const state = {
      pipeline_phase: "unknown" as string,
      next_suggested: null as string | null,
      gates_passed: [] as string[],
      gates_blocked: [] as string[],
      artifacts: {} as Record<string, string | null>,
    }

    // Helpers
    const exists = async (relPath: string): Promise<boolean> => {
      try {
        const result = await Bun.$`ls ${path.join(worktree, relPath)} 2>/dev/null || true`.text()
        return result.trim().length > 0
      } catch {
        return false
      }
    }

    const findLatest = async (glob: string): Promise<string | null> => {
      try {
        const result = await Bun.$`find ${worktree} -path "*${glob}" -type f 2>/dev/null | sort -r | head -1`.text()
        return result.trim() || null
      } catch {
        return null
      }
    }

    // Detectar artefatos de cada fase
    const storyFile = await Bun.$`find ${worktree}/docs/stories -name "*.md" -type f 2>/dev/null | sort -r | head -1`.text().then(s => s.trim()).catch(() => "")
    const testReport = await findLatest("/reports/test-run-")
    const vulnReport = await findLatest("/reports/vuln-scan-")
    const fixReport = await findLatest("/reports/fix-")
    const deployReport = await findLatest("/reports/deploy-dev-")
    const ledger = await exists("docs/ledger.md")

    state.artifacts = {
      latest_story: storyFile || null,
      latest_test_report: testReport,
      latest_vuln_report: vulnReport,
      latest_fix_report: fixReport,
      latest_deploy_report: deployReport,
      ledger_exists: ledger ? "yes" : "no",
    }

    // Checar branch
    const branchResult = await Bun.$`git -C ${worktree} branch --show-current`.text()
    const currentBranch = branchResult.trim()
    const isProtected = ["main", "master", "develop"].includes(currentBranch)

    // Gates
    if (storyFile) {
      state.gates_passed.push("gate-1 (INTENT → Refina)")
      state.gates_passed.push("gate-2 (Refina → Dev)")
    }
    if (!isProtected && currentBranch) {
      state.gates_passed.push("gate-3 (branch de trabalho ativa)")
    } else {
      state.gates_blocked.push(`gate-3 (branch atual é '${currentBranch}' — precisa ser feature/*, fix/* ou chore/*)`)
    }
    if (testReport) {
      state.gates_passed.push("gate-4 (teste executado — verificar relatório para cobertura)")
    }
    if (vulnReport) {
      state.gates_passed.push("gate-5 (scan de vulnerabilidades executado)")
    }

    // Determinar fase atual
    if (deployReport) {
      state.pipeline_phase = "deployed-to-dev"
      state.next_suggested = null
    } else if (fixReport && !deployReport) {
      state.pipeline_phase = "post-fix"
      state.next_suggested = "@testa (revalidar após fix)"
    } else if (vulnReport) {
      state.pipeline_phase = "post-vulnerability-scan"
      state.next_suggested = "@fix (se há findings) | @deploy-dev (se limpo)"
    } else if (testReport) {
      state.pipeline_phase = "post-testing"
      state.next_suggested = "@explora-vulnerabilidades"
    } else if (storyFile) {
      state.pipeline_phase = "stories-ready"
      state.next_suggested = "@desenvolve"
    } else {
      state.pipeline_phase = "not-started"
      state.next_suggested = "@refina-user-stories"
    }

    const out = {
      current_branch: currentBranch,
      pipeline_phase: state.pipeline_phase,
      next_suggested: state.next_suggested,
      gates_passed: state.gates_passed,
      gates_blocked: state.gates_blocked,
      ...(args.verbose ? { artifacts: state.artifacts } : {}),
    }

    return JSON.stringify(out, null, 2)
  },
})
