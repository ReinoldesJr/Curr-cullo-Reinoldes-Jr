import { tool } from "@opencode-ai/plugin"
import path from "path"

/**
 * Verifica se o deploy-dev pode ser autorizado a partir do estado atual do
 * pipeline. Usado pelo agente deploy-dev como última verificação antes de
 * executar, e pelo orquestrador para decidir se chama deploy-dev ou fix.
 */
export default tool({
  description:
    "Verifica se o deploy para dev pode ser autorizado, checando pré-condições: branch não-protegida, testes verdes, scan de vulnerabilidades sem findings críticos/altos, e artefatos de handoff presentes.",
  args: {
    strict: tool.schema
      .boolean()
      .default(true)
      .describe("Se true, qualquer pré-condição faltando bloqueia. Se false, retorna avisos mas permite override."),
    min_coverage_lines: tool.schema
      .number()
      .default(80)
      .describe("Cobertura mínima de linhas (%) exigida"),
    max_high_findings: tool.schema
      .number()
      .default(0)
      .describe("Número máximo de findings com CVSS >= 7.0 em aberto"),
  },
  async execute(args, context) {
    const worktree = context.worktree
    const checks: Array<{ name: string; passed: boolean; message: string }> = []

    // Helpers
    const findLatest = async (glob: string): Promise<string | null> => {
      try {
        const result = await Bun.$`find ${worktree} -path "*${glob}" -type f 2>/dev/null | sort -r | head -1`.text()
        return result.trim() || null
      } catch {
        return null
      }
    }

    // CHECK 1 — Branch não é protegida
    const branchResult = await Bun.$`git -C ${worktree} branch --show-current`.text()
    const currentBranch = branchResult.trim()
    const PROTECTED = ["main", "master", "develop"]
    const isProtected = PROTECTED.includes(currentBranch)

    checks.push({
      name: "branch_not_protected",
      passed: !isProtected && currentBranch.length > 0,
      message: isProtected
        ? `BLOQUEADO: branch atual é '${currentBranch}' (protegida). Mude para feature/*, fix/* ou chore/*.`
        : `Branch de trabalho: '${currentBranch}'`,
    })

    // CHECK 2 — Working tree limpo
    const statusResult = await Bun.$`git -C ${worktree} status --porcelain`.text()
    const hasUncommitted = statusResult.trim().length > 0
    checks.push({
      name: "working_tree_clean",
      passed: !hasUncommitted,
      message: hasUncommitted
        ? "Há mudanças não commitadas. Commit ou stash antes do deploy."
        : "Working tree limpo.",
    })

    // CHECK 3 — Relatório de teste existe e é recente
    const testReport = await findLatest("/reports/test-run-")
    let testReportOK = false
    let coverageLines = 0
    let testsFailed = 0

    if (testReport) {
      try {
        const testContent = await Bun.file(testReport).text()
        // Parse simples: procurar padrões no relatório markdown
        const coverageMatch = testContent.match(/[Cc]obertura[:\s]+([0-9.]+)%|lines[:\s]+([0-9.]+)%/)
        if (coverageMatch) {
          coverageLines = parseFloat(coverageMatch[1] || coverageMatch[2])
        }
        const failedMatch = testContent.match(/[Ff]alharam?[:\s]+(\d+)|[Ff]ailed[:\s]+(\d+)/)
        if (failedMatch) {
          testsFailed = parseInt(failedMatch[1] || failedMatch[2], 10)
        }
        testReportOK = testsFailed === 0 && coverageLines >= args.min_coverage_lines
      } catch {
        // Falha na leitura
      }
    }

    checks.push({
      name: "tests_green",
      passed: testReportOK,
      message: !testReport
        ? "BLOQUEADO: Nenhum test-run-*.md encontrado. Execute @testa primeiro."
        : testsFailed > 0
        ? `BLOQUEADO: ${testsFailed} testes falhando.`
        : coverageLines < args.min_coverage_lines
        ? `BLOQUEADO: cobertura ${coverageLines}% < mínimo ${args.min_coverage_lines}%.`
        : `Testes verdes, cobertura ${coverageLines}%.`,
    })

    // CHECK 4 — Relatório de vulnerabilidade existe e sem críticos
    const vulnReport = await findLatest("/reports/vuln-scan-")
    let vulnReportOK = false
    let criticalCount = 0
    let highCount = 0

    if (vulnReport) {
      try {
        const vulnContent = await Bun.file(vulnReport).text()
        const criticalMatch = vulnContent.match(/[Cc]ritical[:\s]+(\d+)/)
        const highMatch = vulnContent.match(/[Hh]igh[:\s]+(\d+)/)
        if (criticalMatch) criticalCount = parseInt(criticalMatch[1], 10)
        if (highMatch) highCount = parseInt(highMatch[1], 10)
        vulnReportOK = criticalCount === 0 && highCount <= args.max_high_findings
      } catch {
        // Falha na leitura
      }
    }

    checks.push({
      name: "no_blocking_vulnerabilities",
      passed: vulnReportOK,
      message: !vulnReport
        ? "BLOQUEADO: Nenhum vuln-scan-*.md encontrado. Execute @explora-vulnerabilidades primeiro."
        : criticalCount > 0
        ? `BLOQUEADO: ${criticalCount} findings Critical em aberto.`
        : highCount > args.max_high_findings
        ? `BLOQUEADO: ${highCount} findings High (limite: ${args.max_high_findings}).`
        : `Vulnerabilidades: ${criticalCount} critical, ${highCount} high (dentro do limite).`,
    })

    // CHECK 5 — Configuração de deploy para dev existe
    const deployConfigs = [
      "Dockerfile",
      "docker-compose.dev.yml",
      "docker-compose.yml",
      "k8s/dev",
      "manifests/dev",
      "terraform/dev",
      "envs/dev",
      ".github/workflows/deploy-dev.yml",
      "Chart.yaml",
      "serverless.yml",
    ]

    let foundConfig: string | null = null
    for (const cfg of deployConfigs) {
      const check = await Bun.$`ls ${path.join(worktree, cfg)} 2>/dev/null || true`.text()
      if (check.trim()) {
        foundConfig = cfg
        break
      }
    }

    checks.push({
      name: "deploy_config_exists",
      passed: foundConfig !== null,
      message: foundConfig
        ? `Configuração de deploy encontrada: ${foundConfig}`
        : "BLOQUEADO: Nenhuma configuração de deploy detectada (Dockerfile, k8s/dev/, terraform/dev/, etc.)",
    })

    // CHECK 6 — Ledger existe (opcional mas recomendado)
    const ledgerExists = await Bun.$`ls ${path.join(worktree, "docs/ledger.md")} 2>/dev/null || true`.text()
    checks.push({
      name: "ledger_exists",
      passed: ledgerExists.trim().length > 0,
      message: ledgerExists.trim()
        ? "Ledger presente."
        : "Aviso: docs/ledger.md ausente. knowledge-keeper deveria ter criado.",
    })

    // Decisão final
    const blockingChecks = checks.filter(c => !c.passed && c.message.startsWith("BLOQUEADO"))
    const warningChecks = checks.filter(c => !c.passed && !c.message.startsWith("BLOQUEADO"))

    const allowed =
      args.strict
        ? blockingChecks.length === 0 && warningChecks.length === 0
        : blockingChecks.length === 0

    return JSON.stringify({
      allowed,
      mode: args.strict ? "strict" : "lenient",
      current_branch: currentBranch,
      summary: {
        total_checks: checks.length,
        passed: checks.filter(c => c.passed).length,
        blocking: blockingChecks.length,
        warnings: warningChecks.length,
      },
      thresholds_used: {
        min_coverage_lines: args.min_coverage_lines,
        max_high_findings: args.max_high_findings,
      },
      checks,
      next_action: allowed
        ? "Deploy autorizado. Prossiga com @deploy-dev."
        : blockingChecks.length > 0
        ? `Bloqueado por ${blockingChecks.length} pré-condição(ões). Volte ao agente apropriado antes de retentar.`
        : "Bloqueado por avisos. Use strict=false para continuar mesmo assim (override ficará no ledger).",
    }, null, 2)
  },
})
