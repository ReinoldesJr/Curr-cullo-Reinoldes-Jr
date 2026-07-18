---
name: knowledge-ledger
description: Formato do ledger append-only, CHANGELOG Keep-a-Changelog, ADRs e convenções de documentação mantidas pelo knowledge-keeper
---

## Knowledge Ledger

A memória institucional do pipeline. Tudo que aconteceu — execução, decisão,
incidente, override — vira entrada aqui.

## Princípios

1. **Append-only**. Nunca edite entradas passadas. Se uma informação for corrigida,
   adicione uma nova entrada referenciando a anterior.
2. **Honesto**. Inclua falhas, overrides, custos "unknown". O valor do ledger é
   confiabilidade; edição de história destrói valor.
3. **Mínimo necessário**. Não transcreva handoffs completos — sumarize. Detalhes
   ficam nos artefatos referenciados.
4. **Sanitizado**. Nunca registre secrets, tokens, PII, stack traces com dados
   de usuário.

## Arquivos mantidos

```
docs/
├── ledger.md              # Cronológico, toda execução
├── adr/
│   ├── 0001-nome.md       # Architectural Decision Records
│   └── 0002-nome.md
└── stories/               # Produzido por refina-user-stories

reports/
├── cost-YYYY-MM-DD.json   # Agregação diária de tokens/custo
├── cost-summary.md        # Agregado humano (mensal)
├── test-run-TIMESTAMP.md
├── vuln-scan-TIMESTAMP.md
├── fix-TIMESTAMP.md
└── deploy-dev-TIMESTAMP.md

CHANGELOG.md               # Keep-a-Changelog
```

## Formato do `docs/ledger.md`

```markdown
# Ledger

Registro append-only do pipeline. Ordem: mais recente no topo.

---

## 2026-04-16 10:42 — deploy-dev
- **Run**: `01HXXXX...`
- **Fase**: deploy-dev
- **Status**: success
- **Artefato**: `reports/deploy-dev-2026-04-16T10-42-15.md`
- **Duração**: 38s
- **Tokens (in/out)**: 3200 / 850
- **Custo**: USD 0.022
- **Notas**: Deploy de `feature/password-reset` → dev. Endpoint: https://dev.api.example.com

## 2026-04-16 10:38 — explora-vulnerabilidades
- **Run**: `01HXXXX...`
- **Fase**: explora-vulnerabilidades
- **Status**: success
- **Artefato**: `reports/vuln-scan-2026-04-16T10-38-02.md`
- **Findings**: 0 Critical, 0 High, 2 Medium (documentados em ADR-0018)
- **Score**: 88/100
- **Tokens (in/out)**: 28400 / 4100
- **Custo**: USD 0.147

## 2026-04-16 10:25 — testa
- **Run**: `01HXXXX...`
- **Fase**: testa
- **Status**: success
- **Artefato**: `reports/test-run-2026-04-16T10-25-44.md`
- **Testes**: 142 passed, 0 failed
- **Cobertura**: lines 87%, branches 82%
- **Tokens (in/out)**: 12100 / 1800
- **Custo**: USD 0.063

(...)

---

## 2026-04-15 — Override registrado
- **Tipo**: Gate 5 override
- **Run**: `01HYYYY...`
- **Justificativa**: CVE-2026-XXXX em dependência transitiva sem patch disponível
- **ADR**: `docs/adr/0018-accept-cve-2026-xxxx.md`
- **Autorizadores**: @joao (dev lead), @maria (security)
- **Prazo de correção**: 2026-05-15

---
```

## CHANGELOG.md — Keep-a-Changelog

Formato: https://keepachangelog.com/en/1.1.0/

```markdown
# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Endpoint POST /api/password-reset (US-2026-04-16-1)

### Fixed
- Rate limit bypass em /api/users (CVE-2026-XXXX via dep)

### Security
- Upgrade de `somelib` 1.2.3 → 1.2.9 corrige CVE-2026-XXXX

## [2026.04.16-dev.1] - 2026-04-16

### Added
- ...

## [2026.04.15-dev.3] - 2026-04-15

### Fixed
- ...
```

**Regra**: a cada `deploy-dev` bem-sucedido, o knowledge-keeper promove `[Unreleased]`
para `[YYYY.MM.DD-dev.N]` onde N é sequencial do dia.

## ADR — Architectural Decision Records

Padrão minimal. Formato: `docs/adr/{NNNN}-{slug}.md`

```markdown
# ADR 0018 — Aceitar CVE-2026-XXXX em produção temporariamente

- **Data**: 2026-04-15
- **Status**: Accepted
- **Decididores**: @joao, @maria
- **Contexto do pipeline**: Run `01HYYYY...`

## Contexto

A biblioteca `somelib@1.2.3` possui CVE-2026-XXXX (CVSS 7.2, High). Ela é dep
transitiva de `coreframework@4.0`, que ainda não publicou release com patch.
Bloquear o deploy paralisaria features não relacionadas.

## Decisão

Aceitar o risco temporariamente, com mitigações compensatórias:

1. WAF rule bloqueando o vetor conhecido (input com pattern `XYZ`)
2. Logging extra no endpoint afetado
3. Prazo: upgrade obrigatório até 2026-05-15 ou rollback

## Consequências

- ✅ Deploys continuam fluindo
- ❌ Risco residual até upgrade
- ⚠️ Adiciona item permanente na agenda de segurança até fechar

## Alternativas consideradas

1. Patch manual da lib: rejeitado (difícil manutenção)
2. Substituir `coreframework`: rejeitado (esforço de semanas)
3. Aguardar release oficial: aceito com prazo
```

## Quando criar um ADR

- Override de qualquer gate
- Escolha arquitetural com trade-offs
- Aceitação de dívida técnica
- Mudança de padrão do projeto
- Decisão que outro agente/humano precisará entender em 6 meses

## Quando **não** criar ADR

- Decisões triviais ("usar async/await")
- Seguir padrão já estabelecido do projeto
- Bug fix isolado

## Retenção

| Arquivo | Retenção |
|---|---|
| `docs/ledger.md` | Indefinida (append-only) |
| `reports/cost-*.json` | 2 anos |
| `reports/test-run-*.md` | 90 dias |
| `reports/vuln-scan-*.md` | 1 ano |
| `docs/adr/*.md` | Indefinida |
| `CHANGELOG.md` | Indefinida |

Purging de reports antigos é responsabilidade do knowledge-keeper, mas nunca
do ledger ou ADRs.
