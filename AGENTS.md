# Pipeline de Agentes — Regras do Projeto

## Identidade
Este é um pipeline agêntico organizado em torno de um **orquestrador** que coordena
seis agentes especialistas e um **knowledge-keeper** de observabilidade.

Diagrama do fluxo:

```
                                          ┌──────────────────┐
                                          │ knowledge-keeper │◀─── logs de todos
                                          └──────────────────┘
                                                    ▲
                                                    │
USUÁRIO ─▶ orquestrador ─▶ refina-user-stories ─▶ desenvolve ─▶ testa ─┬─▶ explora-vulnerabilidades ─▶ deploy-dev
                │                                                      │                │
                └──────────────── (contexto) ──────────────────────────┘                ▼
                                                                                       fix
                                                                                        │
                                                                                        └─▶ testa (loop)
```

## Convenções

### Comunicação entre agentes
- Idioma: **português** (código e commits em inglês)
- Cada agente produz um **artefato de saída** consumido pelo próximo
- Todo artefato deve ir também para o `knowledge-keeper` (ledger)

### Artefatos produzidos
| Agente | Artefato |
|---|---|
| refina-user-stories | `docs/stories/YYYY-MM-DD-{slug}.md` |
| desenvolve | código + diff resumido |
| testa | `reports/test-run-{ts}.md` |
| explora-vulnerabilidades | `reports/vuln-scan-{ts}.md` |
| fix | diff + notas de correção |
| knowledge-keeper | `CHANGELOG.md`, `docs/ledger.md`, `reports/cost-{ts}.json` |
| deploy-dev | `reports/deploy-dev-{ts}.md` |

### Git
- Branches: `feature/{slug}`, `fix/{slug}`, `chore/{slug}`
- Commits: inglês, presente, capitalizado (`"Add X"`, `"Fix Y"`)
- **NUNCA** push direto em `main` / `master` / `develop`
- Deploy em dev é permitido; qualquer outro ambiente exige human-in-the-loop

## Princípios de governança (do playbook)

1. **Governança por arquitetura** — restrições estão no `opencode.json`, não apenas
   na documentação. Se pode ser esquecida, não é governável.
2. **Menor privilégio agêntico** — cada agente só tem as ferramentas que seu escopo
   exige. Agentes de análise são read-only; o `fix` pode editar; só o `deploy-dev`
   faz push em `dev`.
3. **Autonomia auditável** — toda decisão passa pelo `knowledge-keeper`. Sem ledger,
   sem autonomia.

## Gates

| Gate | Transição | Condição de bloqueio |
|---|---|---|
| Gate 1 | USER → REFINA | INTENT vago ou sem critério de sucesso |
| Gate 2 | REFINA → DESENVOLVE | User stories sem Given/When/Then |
| Gate 3 | DESENVOLVE → TESTA | Código não compila, testes não foram escritos |
| Gate 4 | TESTA → EXPLORA | Falhas de teste em aberto ou cobertura < 80% |
| Gate 5 | EXPLORA → FIX ou DEPLOY | Findings CVSS ≥ 7.0 bloqueiam deploy |
| Gate 6 | FIX → TESTA (loop) | Máximo 3 iterações — após isso escala para humano |
| Gate 7 | EXPLORA → DEPLOY | Score de segurança < 80 bloqueia |

## Skills disponíveis

Skills são carregadas sob demanda pelos agentes:

- `governance-gates` — Definição formal dos gates e condições de bloqueio
- `user-stories-format` — INVEST + Given/When/Then + Definition of Done
- `vulnerability-scanning` — SAST, DAST, auditoria, correlação com CVE
- `token-cost-tracking` — Como o knowledge-keeper contabiliza tokens/custo
- `knowledge-ledger` — Formato do ledger, CHANGELOG, ADRs

## Tools customizadas

- `pipeline-status.ts` — Consulta em que fase do pipeline estamos
- `cost-tracker.ts` — Registra tokens consumidos e custo por agente
- `changelog-updater.ts` — Atualiza o `CHANGELOG.md` a partir de git log
- `deploy-guard.ts` — Verifica se deploy pode avançar (testes OK, scan OK)

## Observabilidade obrigatória

Todo agente DEVE, ao final de sua execução, emitir um **handoff summary**
para o `knowledge-keeper` no formato:

```yaml
agent: <nome>
phase: <fase-do-pipeline>
started_at: <ISO 8601>
ended_at: <ISO 8601>
artifacts:
  - path: <caminho>
    kind: <story|code|test-report|vuln-report|deploy-report>
status: success | partial | failed
cost:
  input_tokens: <n>
  output_tokens: <n>
  estimated_usd: <n>
next_agent: <nome ou null se final>
notes: <texto livre, 1-3 linhas>
```

Sem handoff summary, a fase é considerada incompleta.
