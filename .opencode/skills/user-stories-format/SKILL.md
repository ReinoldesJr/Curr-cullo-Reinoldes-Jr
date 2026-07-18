---
name: user-stories-format
description: Formato canônico de user stories no pipeline — INVEST, Given/When/Then, Definition of Done e antipadrões a evitar
---

## User Stories no pipeline

Este pipeline é opinativo sobre formato de user story. Stories soltas ou apenas descritivas
não produzem código claro.

### Princípio INVEST

- **I**ndependent — não depende de outra story para ser implementada
- **N**egotiable — descreve **o quê**, não **o como**
- **V**aluable — entrega valor observável para alguém
- **E**stimable — é possível estimar tamanho
- **S**mall — cabe em 1-3 dias de trabalho
- **T**estable — tem critérios verificáveis

### Template canônico

```markdown
## Story US-{YYYY-MM-DD}-{n}: {título curto}

**Como** {persona}
**Quero** {ação}
**Para que** {benefício}

### Contexto de negócio
{2-3 frases explicando por que essa story existe}

### Critérios de aceitação

#### Cenário 1: Happy path
- **Dado** que o usuário está autenticado
- **E** tem permissão de admin
- **Quando** envia POST /api/users com body válido
- **Então** a resposta é 201 Created
- **E** o usuário aparece em GET /api/users

#### Cenário 2: Erro de validação
- **Dado** um body sem campo `email`
- **Quando** envia POST /api/users
- **Então** a resposta é 422
- **E** o corpo contém `{"error": "email is required"}`

#### Cenário 3: Não autorizado
- **Dado** um usuário sem permissão admin
- **Quando** envia POST /api/users
- **Então** a resposta é 403

### Requisitos não-funcionais
- **Performance**: P95 < 200ms
- **Segurança**: rate limit 10 req/min por IP; input sanitização obrigatória
- **Observabilidade**: log estruturado em cada 4xx/5xx; métrica de latência

### Definition of Done
- [ ] Testes unitários passando (≥ 80% cobertura)
- [ ] Testes de integração passando
- [ ] Endpoint documentado em OpenAPI
- [ ] Sem findings de segurança CVSS ≥ 7.0
- [ ] Deploy em dev bem-sucedido
- [ ] Entrada no CHANGELOG

### Fora de escopo
- Recuperação de senha (outra story)
- Perfil expandido (outra story)

### Dúvidas em aberto
- Nenhuma (se tiver, bloqueia Gate 2)
```

## Antipadrões

### ❌ Story técnica sem valor

```
Como desenvolvedor
Quero refatorar o módulo X
Para que o código fique mais limpo
```

**Por que é ruim**: ninguém consegue testar "código limpo". Não há critério observável.

**Corrigido**: transforme em ADR ou em débito técnico no ledger, não em story.

---

### ❌ Story gigantesca

```
Como usuário
Quero um módulo completo de autenticação
Para que eu possa usar o sistema
```

**Por que é ruim**: não é Small. Produz PRs de 2000 linhas.

**Corrigido**: quebre em:
- US-1: Login com email/senha
- US-2: Logout
- US-3: Recuperação de senha
- US-4: MFA (opcional)

---

### ❌ Story sem Given/When/Then

```
Usuário precisa fazer login.
```

**Por que é ruim**: como `@desenvolve` e `@testa` sabem se terminaram?

**Corrigido**: adicione cenários concretos.

---

### ❌ "Como usuário quero [feature] para que [benefício]" sem persona específica

Quando todas as stories começam com "Como usuário", tudo colapsa na mesma persona.

**Corrigido**: seja específico: "Como visitante não autenticado", "Como admin", "Como cliente corporativo".

## Dicas de nomenclatura

- Título curto: máximo 60 caracteres
- ID: `US-YYYY-MM-DD-N` onde N é sequencial dentro do dia
- Slug do arquivo: `docs/stories/YYYY-MM-DD-{slug-em-kebab-case}.md`

## Handoff checklist do refina-user-stories

Antes de enviar para `@desenvolve`, verifique:

- [ ] Toda story tem formato `Como/Quero/Para que`
- [ ] Toda story tem ≥ 1 cenário happy path
- [ ] Toda story tem ≥ 1 cenário de erro
- [ ] Requisitos não-funcionais preenchidos (ou declarados "n/a" explicitamente)
- [ ] Definition of Done marcada como template
- [ ] Fora de escopo declarado
- [ ] Dúvidas em aberto resolvidas ou escaladas
