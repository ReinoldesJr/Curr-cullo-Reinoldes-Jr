import { tool } from "@opencode-ai/plugin"
import path from "path"

/**
 * Registra o consumo de tokens e custo estimado de uma execução de agente.
 * Consulta a tabela de preços em .opencode/pricing.json e apendia no
 * reports/cost-{YYYY-MM-DD}.json.
 */
export default tool({
  description:
    "Registra consumo de tokens e custo estimado de um agente no relatório diário. Usado pelos agentes ao final de cada fase para alimentar o knowledge-keeper.",
  args: {
    agent_name: tool.schema
      .string()
      .describe("Nome do agente que está reportando (ex: 'refina-user-stories')"),
    model: tool.schema
      .string()
      .describe("Identificador do modelo usado (ex: 'anthropic/claude-sonnet-4-20250514')"),
    input_tokens: tool.schema
      .number()
      .describe("Tokens de entrada consumidos"),
    output_tokens: tool.schema
      .number()
      .describe("Tokens de saída gerados"),
    cache_creation_tokens: tool.schema
      .number()
      .default(0)
      .describe("Tokens gastos em escrita de cache (opcional)"),
    cache_read_tokens: tool.schema
      .number()
      .default(0)
      .describe("Tokens economizados via leitura de cache (opcional)"),
    run_id: tool.schema
      .string()
      .describe("ID único do run do pipeline (ULID ou UUID)"),
    intent: tool.schema
      .string()
      .optional()
      .describe("Descrição curta do INTENT que disparou o run"),
  },
  async execute(args, context) {
    const worktree = context.worktree
    const today = new Date().toISOString().slice(0, 10) // YYYY-MM-DD
    const reportPath = path.join(worktree, "reports", `cost-${today}.json`)
    const pricingPath = path.join(worktree, ".opencode", "pricing.json")

    // Carregar tabela de preços
    let pricing: Record<string, any> = {}
    try {
      const pricingRaw = await Bun.file(pricingPath).text()
      pricing = JSON.parse(pricingRaw).pricing || {}
    } catch {
      // Tabela de preços ausente — seguir com custo unknown
    }

    // Calcular custo
    const modelPricing = pricing[args.model]
    let estimated_usd: number | "unknown" = "unknown"

    if (modelPricing) {
      const M = 1_000_000
      estimated_usd = Number(
        (
          (args.input_tokens / M) * (modelPricing.input_per_mtok || 0) +
          (args.output_tokens / M) * (modelPricing.output_per_mtok || 0) +
          (args.cache_creation_tokens / M) * (modelPricing.cache_write_per_mtok || 0) +
          (args.cache_read_tokens / M) * (modelPricing.cache_read_per_mtok || 0)
        ).toFixed(6)
      )
    }

    // Carregar ou inicializar o report do dia
    let report: any = {
      date: today,
      currency: "USD",
      pricing_snapshot_date: pricing ? (await Bun.file(pricingPath).text().then(t => JSON.parse(t).updated_at).catch(() => "unknown")) : "unknown",
      pipeline_runs: [],
      daily_total_usd: 0,
      daily_input_tokens: 0,
      daily_output_tokens: 0,
      runs_count: 0,
    }

    try {
      const existing = await Bun.file(reportPath).text()
      report = JSON.parse(existing)
    } catch {
      // Primeiro registro do dia
      await Bun.$`mkdir -p ${path.join(worktree, "reports")}`.quiet()
    }

    // Localizar ou criar run
    let run = report.pipeline_runs.find((r: any) => r.run_id === args.run_id)
    if (!run) {
      run = {
        run_id: args.run_id,
        started_at: new Date().toISOString(),
        ended_at: null,
        trigger_intent: args.intent || null,
        status: "in_progress",
        agents: [],
        total_usd: 0,
      }
      report.pipeline_runs.push(run)
      report.runs_count = report.pipeline_runs.length
    }

    // Adicionar entrada do agente
    run.agents.push({
      name: args.agent_name,
      model: args.model,
      input_tokens: args.input_tokens,
      output_tokens: args.output_tokens,
      cache_creation_tokens: args.cache_creation_tokens || 0,
      cache_read_tokens: args.cache_read_tokens || 0,
      estimated_usd,
      timestamp: new Date().toISOString(),
    })

    // Atualizar totais
    if (typeof estimated_usd === "number") {
      run.total_usd = Number((run.total_usd + estimated_usd).toFixed(6))
      report.daily_total_usd = Number((report.daily_total_usd + estimated_usd).toFixed(6))
    }
    report.daily_input_tokens += args.input_tokens
    report.daily_output_tokens += args.output_tokens
    run.ended_at = new Date().toISOString()

    // Persistir
    await Bun.write(reportPath, JSON.stringify(report, null, 2))

    return JSON.stringify({
      recorded: true,
      report_path: reportPath,
      agent: args.agent_name,
      run_id: args.run_id,
      estimated_usd,
      run_total_usd: run.total_usd,
      daily_total_usd: report.daily_total_usd,
      warnings:
        estimated_usd === "unknown"
          ? [`Modelo '${args.model}' não encontrado em ${pricingPath}. Custo marcado como unknown.`]
          : [],
    })
  },
})
