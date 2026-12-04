# Simuladores de Linguagens Regulares — LFTC

Site em React com uma seção para cada formalismo das linguagens regulares:

| Rota | Seção |
|------|-------|
| `#/er` | Simulador de ER (notação formal → AFND-ε de Thompson) e `#/er/regex` (Testador de REGEX) |
| `#/gr` | Simulador de Gramáticas Regulares (GLD, GLE, GLUD, GLUE, derivação, árvore, GR → AF) |
| `#/af` | Simulador de Autômatos Finitos por diagrama de estados (AFD/AFND, passo a passo, entrada única e múltiplas) |

## Comandos

```sh
npm install
npm run dev      # servidor de desenvolvimento
npm test         # testes da lógica (Vitest)
npm run build    # gera dist/ (abre em qualquer hospedagem estática)
```

## Estrutura

- `src/nucleo/automato.js` — modelo de AF e algoritmos comuns (fecho-ε, simulação, δ, cadeias aceitas, layout)
- `src/er/`, `src/gr/`, `src/af/` — lógica e páginas de cada simulador
- `src/comum/` — diagrama SVG, fita, controles de passo, tabelas
- `sim_ER/` — versão antiga em HTML puro (substituída por `src/er/`)
