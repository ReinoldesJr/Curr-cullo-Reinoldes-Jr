import { tool } from "@opencode-ai/plugin"
import path from "path"

/**
 * Promove a seção [Unreleased] do CHANGELOG.md para uma versão datada,
 * seguindo o padrão [YYYY.MM.DD-dev.N]. Usado pelo knowledge-keeper
 * após cada deploy-dev bem-sucedido.
 */
export default tool({
  description:
    "Promove a seção [Unreleased] do CHANGELOG.md para uma versão datada [YYYY.MM.DD-dev.N]. Usado pelo knowledge-keeper após cada deploy bem-sucedido.",
  args: {
    mode: tool.schema
      .enum(["promote", "append_entry"])
      .describe("'promote' congela [Unreleased] como versão; 'append_entry' adiciona uma linha em seção de [Unreleased]"),
    section: tool.schema
      .enum(["Added", "Changed", "Deprecated", "Removed", "Fixed", "Security"])
      .optional()
      .describe("Seção para mode='append_entry'"),
    entry: tool.schema
      .string()
      .optional()
      .describe("Texto do item para mode='append_entry'"),
  },
  async execute(args, context) {
    const worktree = context.worktree
    const changelogPath = path.join(worktree, "CHANGELOG.md")
    const today = new Date().toISOString().slice(0, 10) // YYYY-MM-DD
    const dateVersion = today.replace(/-/g, ".")

    // Template inicial se não existe
    const initialTemplate = `# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

### Changed

### Deprecated

### Removed

### Fixed

### Security

`

    // Carregar ou criar
    let content: string
    try {
      content = await Bun.file(changelogPath).text()
    } catch {
      content = initialTemplate
    }

    if (args.mode === "append_entry") {
      if (!args.section || !args.entry) {
        return JSON.stringify({
          success: false,
          error: "mode=append_entry exige 'section' e 'entry'",
        })
      }

      // Encontrar seção ### {args.section} dentro de ## [Unreleased]
      const unreleasedRegex = /## \[Unreleased\][\s\S]*?(?=\n## |$)/
      const unreleasedMatch = content.match(unreleasedRegex)
      if (!unreleasedMatch) {
        // Criar [Unreleased] no topo após o header
        content = content.replace(
          /(# Changelog[\s\S]*?\n)/,
          `$1\n## [Unreleased]\n\n### ${args.section}\n- ${args.entry}\n`
        )
      } else {
        let unreleased = unreleasedMatch[0]
        const sectionRegex = new RegExp(`### ${args.section}([\\s\\S]*?)(?=\\n### |$)`, "m")
        if (sectionRegex.test(unreleased)) {
          unreleased = unreleased.replace(sectionRegex, (full, body) => {
            const lines = body.split("\n").filter((l: string) => l.trim())
            lines.push(`- ${args.entry}`)
            return `### ${args.section}\n${lines.join("\n")}\n`
          })
        } else {
          unreleased = unreleased.trimEnd() + `\n\n### ${args.section}\n- ${args.entry}\n`
        }
        content = content.replace(unreleasedRegex, unreleased)
      }

      await Bun.write(changelogPath, content)
      return JSON.stringify({
        success: true,
        mode: "append_entry",
        section: args.section,
        entry: args.entry,
        path: changelogPath,
      })
    }

    // mode === "promote"

    // Contar quantas versões do dia já existem para determinar N
    const existingToday = [...content.matchAll(new RegExp(`\\[${dateVersion}-dev\\.(\\d+)\\]`, "g"))]
      .map(m => parseInt(m[1], 10))
    const n = existingToday.length === 0 ? 1 : Math.max(...existingToday) + 1
    const newVersion = `${dateVersion}-dev.${n}`

    // Extrair conteúdo de [Unreleased]
    const unreleasedMatch = content.match(/## \[Unreleased\]([\s\S]*?)(?=\n## |$)/)
    if (!unreleasedMatch) {
      return JSON.stringify({
        success: false,
        error: "Nenhuma seção [Unreleased] encontrada. Nada a promover.",
      })
    }

    const unreleasedBody = unreleasedMatch[1].trim()
    if (!unreleasedBody || unreleasedBody.split("\n").every(l => !l.trim() || l.startsWith("### "))) {
      return JSON.stringify({
        success: false,
        error: "[Unreleased] está vazia. Adicione entradas antes de promover.",
      })
    }

    // Substituir [Unreleased] com novo [Unreleased] vazio + nova versão com conteúdo
    const newUnreleased = `## [Unreleased]

### Added

### Changed

### Deprecated

### Removed

### Fixed

### Security

## [${newVersion}] - ${today}
${unreleasedBody}
`
    content = content.replace(/## \[Unreleased\][\s\S]*?(?=\n## |$)/, newUnreleased)

    await Bun.write(changelogPath, content)

    return JSON.stringify({
      success: true,
      mode: "promote",
      new_version: newVersion,
      date: today,
      path: changelogPath,
    })
  },
})
