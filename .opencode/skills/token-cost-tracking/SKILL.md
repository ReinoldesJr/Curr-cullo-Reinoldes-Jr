---
name: token-cost-tracking
description: Como o knowledge-keeper contabiliza tokens consumidos, calcula custo estimado por agente e agrega em relatórios diários
---

## Token & Cost Tracking

Skill consumida pelo `@knowledge-keeper`. Define como cada execução de agente é
contabilizada e agregada em relatório diário.

## Princípio

**Todo agente reporta seu próprio consumo** no handoff. O knowledge-keeper apenas
soma e persiste. Se o handoff não trouxer o campo `cost`, registre como `unknown`
e alerte — não invente números.

## Formato do campo `cost` no handoff

```yaml
cost:
  input_tokens: 15400
  output_tokens: 3200
  cache_creation_tokens: 0    # Anthropic prompt caching (opcional)
  cache_read_tokens: 0        # Anthropic prompt caching (opcional)
  model: anthropic/claude-sonnet-4-20250514
  estimated_usd: 0.0512       # calculado pelo agente, knowledge-keeper valida
```

## Tabela de preços de referência

Mantenha em `.opencode/pricing.json` e versione junto com o código. Exemplo
(valores apenas ilustrativos, **consulte a documentação oficial do provedor** antes
de usar em produção):

```json
{
  "updated_at": "2026-04-01",
  "source": "https://docs.claude.com/en/docs/about-claude/pricing",
  "pricing": {
    "anthropic/claude-sonnet-4-20250514": {
      "input_per_mtok": 3.00,
      "output_per_mtok": 15.00,
      "cache_write_per_mtok": 3.75,
      "cache_read_per_mtok": 0.30
    },
    "anthropic/claude-opus-4-6": {
      "input_per_mtok": 15.00,
      "output_per_mtok": 75.00
    },
    "anthropic/claude-haiku-4-5": {
      "input_per_mtok": 1.00,
      "output_per_mtok": 5.00
    },
    "minimax/minimax-m2-text-32k": {
      "input_per_mtok": 0.30,
      "output_per_mtok": 1.20
    }
  }
}
```

> **Importante**: preços acima são exemplos. Consulte a documentação oficial de cada
> provedor (Anthropic, OpenRouter etc.) e atualize este arquivo periodicamente.

## Fórmula de cálculo

```
cost_usd =
    (input_tokens          / 1_000_000) * input_per_mtok
  + (output_tokens         / 1_000_000) * output_per_mtok
  + (cache_creation_tokens / 1_000_000) * cache_write_per_mtok
  + (cache_read_tokens     / 1_000_000) * cache_read_per_mtok
```

## Arquivo de agregação diário

`reports/cost-{YYYY-MM-DD}.json`:

```json
{
  "date": "2026-04-16",
  "currency": "USD",
  "pricing_snapshot_date": "2026-04-01",
  "pipeline_runs": [
    {
      "run_id": "01HXXXX...",
      "started_at": "2026-04-16T10:00:00Z",
      "ended_at": "2026-04-16T10:42:00Z",
      "trigger_intent": "Adicionar endpoint de reset de senha",
      "status": "success",
      "agents": [
        {
          "name": "refina-user-stories",
          "model": "anthropic/claude-sonnet-4-20250514",
          "input_tokens": 8200,
          "output_tokens": 2100,
          "estimated_usd": 0.0561
        },
        {
          "name": "desenvolve",
          "model": "anthropic/claude-sonnet-4-20250514",
          "input_tokens": 42000,
          "output_tokens": 11200,
          "estimated_usd": 0.294
        }
      ],
      "total_usd": 0.3501
    }
  ],
  "daily_total_usd": 0.3501,
  "daily_input_tokens": 50200,
  "daily_output_tokens": 13300,
  "runs_count": 1
}
```

## Relatório humano

Além do JSON, o knowledge-keeper gera `reports/cost-summary.md` (mensal):

```markdown
## Custos do pipeline — Abril/2026

| Dia | Runs | Total USD | Agente mais caro |
|---|---|---|---|
| 01 | 3 | 1.42 | desenvolve |
| 02 | 5 | 2.18 | desenvolve |
| ... |
| **Total** | **87** | **54.20** | **desenvolve** |

### Top 5 runs mais caros do mês
1. run_id=... intent="..." USD 3.80
2. ...

### Anomalias
- 2026-04-12: run consumiu 8.50 USD (3× média). Causa: loop fix↔testa em 3 iterações
  (CVE sem patch trivial — ADR-0034).
```

## Alertas

O knowledge-keeper deve sinalizar quando:

| Condição | Ação |
|---|---|
| Run custou > 2× média dos últimos 30 runs | Nota de atenção no ledger |
| Diário > orçamento configurado | Alerta explícito para o orquestrador |
| Agente consumiu > 50% do esperado para seu escopo | Nota no ledger + sugestão de revisar escopo |

Essas heurísticas conectam com o **Princípio 2 do playbook** (menor privilégio
agêntico): custo descontrolado é sinal de escopo mal definido.

## Custos "unknown"

Se o agente não reportou cost:

```yaml
cost:
  status: unknown
  reason: "handoff malformado | agente não emitiu cost | modelo não na tabela"
```

O knowledge-keeper **registra mesmo assim** e soma 0 no agregado, mas marca
`cost_integrity: partial` no run. Isso mantém rastreabilidade honesta sem
contaminar a agregação com palpites.
