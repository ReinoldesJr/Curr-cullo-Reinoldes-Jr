---
name: governance-gates
description: Definição formal dos 7 gates do pipeline agêntico, suas pré-condições, condições de bloqueio e critérios de override
---

## Gates do Pipeline

O pipeline tem **7 gates** (mais que os 4 do playbook base, porque este pipeline tem
um loop fix ↔ testa que precisa de seu próprio gate).

### Gate 1 — USUÁRIO → REFINA
**Transição**: INTENT recebido → refina-user-stories
**Passa se**:
- INTENT tem objetivo declarado (1-2 frases)
- INTENT tem pelo menos uma restrição explícita (ou declaração de "sem restrições")
- INTENT tem critério de sucesso mensurável

**Bloqueia se**:
- Uso de verbos vagos ("melhorar", "otimizar") sem métrica
- Escopo implícito ("você entende o que eu quis dizer")

**Override**: O usuário pode pedir para prosseguir mesmo com INTENT vago, desde que
o orquestrador registre a ressalva no ledger.

---

### Gate 2 — REFINA → DESENVOLVE
**Transição**: user stories prontas → implementação
**Passa se**:
- Toda story tem formato `Como <persona> quero <ação> para que <benefício>`
- Toda story tem ao menos um cenário `Given/When/Then`
- Definition of Done está explícita
- `open_questions` do handoff está vazia

**Bloqueia se**:
- Há ambiguidade funcional não resolvida
- Requisitos não-funcionais ausentes (segurança, performance, observabilidade)

**Override**: não há — stories ambíguas produzem código ambíguo. Volte para o
orquestrador e esclareça com o humano.

---

### Gate 3 — DESENVOLVE → TESTA
**Transição**: código escrito → validação
**Passa se**:
- Código compila / interpreta sem erros de sintaxe
- Testes foram adicionados (pelo menos 1 por cenário Given/When/Then)
- Não há commits fora da branch de trabalho

**Bloqueia se**:
- Build quebrado
- Nenhum teste foi adicionado (TDD quebrado)

---

### Gate 4 — TESTA → EXPLORA
**Transição**: resultados de teste → análise de segurança
**Passa se**:
- 100% dos testes passando
- Cobertura de linhas ≥ 80%
- Cobertura de branches ≥ 75%
- Nenhum skip sem justificativa documentada

**Bloqueia se**:
- Qualquer teste em vermelho
- Cobertura abaixo dos thresholds

**Override**: Cobertura pode ficar 5 pontos abaixo do threshold com justificativa
documentada em ADR (tipicamente para código de glue / configuração).

---

### Gate 5 — EXPLORA → (FIX | DEPLOY)
**Transição**: relatório de vulnerabilidades
**Passa direto para DEPLOY se**:
- Nenhum finding CVSS ≥ 7.0
- Nenhum secret hardcoded detectado
- Security score ≥ 80

**Vai para FIX se**:
- Há pelo menos um finding CVSS ≥ 7.0
- Ou secret detectado em código
- Ou security score < 80

**Override**: Aceitar um High em aberto exige ADR com:
- Justificativa técnica
- Avaliação de exploitability no contexto
- Plano de mitigação compensatório
- Prazo explícito para correção
- Assinatura de duas pessoas (humanos)

---

### Gate 6 — FIX → TESTA (loop)
**Transição**: correção aplicada → revalidação
**Passa se**:
- Iteração atual do loop é ≤ 3
- Testes verdes após o fix
- Finding original não aparece mais no próximo scan

**Bloqueia se**:
- Iteração > 3 → **escalar para humano**
- Fix introduziu regressão (novo teste falhando)

---

### Gate 7 — EXPLORA → DEPLOY (final)
**Transição**: tudo limpo → deploy em dev
**Passa se**:
- Gate 4 verde
- Gate 5 verde (ou FIX resolveu)
- Branch não é main/develop/master
- Configuração de deploy para `dev` existe

**Bloqueia se**:
- Qualquer uma das condições acima falha

---

## Comportamento padrão em qualquer gate

Quando em dúvida: **bloqueie**.

Override existe, mas:
1. Deixa rastro no ledger
2. Exige notas explícitas de quem autorizou
3. Em caso de Gate 5, exige ADR

Ninguém passa por gate quebrado silenciosamente.

## Tabela resumo

| Gate | De → Para | Bloqueio principal | Override possível |
|---|---|---|---|
| 1 | User → Refina | INTENT vago | Sim, com ressalva |
| 2 | Refina → Dev | Story sem G/W/T | Não |
| 3 | Dev → Testa | Build quebrado | Não |
| 4 | Testa → Explora | Cobertura < 80% | Sim, via ADR |
| 5 | Explora → Fix/Deploy | CVSS ≥ 7.0 | Sim, via ADR duplamente assinado |
| 6 | Fix → Testa | 4ª iteração | Escala para humano |
| 7 | Explora → Deploy | Pré-condições não atendidas | Não |
