# System Design

## Architecture Overview

Landing page de 5 páginas (Início, Serviços, Portfólio, Projetos, Sobre) com design system próprio.

## Component Tree

```
App
├── Layout
│   ├── Header (Nav)
│   ├── Main (Pages)
│   └── Footer
├── Pages
│   ├── Home
│   ├── Services
│   ├── Portfolio
│   ├── Projects
│   └── About
└── Shared
    ├── Button
    ├── Card
    └── Section
```

## Data Flow

- Static site com conteúdo definido em dados locais
- Formulário de contato com validação
- Animações scroll-driven via Intersection Observer

## Routes

| Path | Page | Agent |
|---|---|---|
| / | Home | hero.md |
| /servicos | Services | layout.md |
| /portfolio | Portfolio | design.md |
| /projetos | Projects | frontend.md |
| /sobre | About | frontend.md |
