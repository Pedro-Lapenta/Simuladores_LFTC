// Exemplos das Aulas 03 e 04
export const EXEMPLOS_GR = [
  {
    nome: "(a|b)*(aa|bb) — GLD (Aula 03, ex. 1)",
    texto: "S → aS | bS | A\nA → aa | bb",
    cadeias: ["babb", "aa", "abaa", "ab", "a", "ε"],
  },
  { nome: "a(ba)* — GLD", texto: "S → aA\nA → baA | ε", cadeias: ["ababa", "a", "aba", "ab", "ε", "abab"] },
  { nome: "a(ba)* — GLE", texto: "S → Sba | a", cadeias: ["ababa", "a", "aba", "ab", "ε", "abab"] },
  { nome: "a(ba)* — GLUD", texto: "S → aA\nA → bB | ε\nB → aA", cadeias: ["ababa", "a", "aba", "ab", "ε"] },
  { nome: "a(ba)* — GLUE", texto: "S → Aa | a\nA → Sb", cadeias: ["ababa", "a", "aba", "ab", "ε"] },
  {
    nome: "Número de 1's múltiplo de 3 — GLUD (Aula 04, L1)",
    texto: "S → 0S | 1A | ε\nA → 0A | 1B\nB → 0B | 1S",
    cadeias: ["000111", "111111", "ε", "011", "00001"],
  },
  {
    nome: "Contém 001 — GLUD (Aula 04, L2)",
    texto: "S → 0S | 1S | 0A\nA → 0B\nB → 1C\nC → 0C | 1C | ε",
    cadeias: ["001", "1001111", "11100111111", "011", "000"],
  },
  {
    nome: "Não é regular: S → AB (Aula 03)",
    texto: "S → AB\nA → a | AB\nB → b",
    cadeias: ["abb", "ab", "abbb", "ba"],
  },
];
