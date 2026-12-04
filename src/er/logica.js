// Simulador de ER em notação formal
// ER -> árvore sintática -> AFND-ε (construção de Thompson) -> modelo comum de AF

import { EPSILON, VAZIO, montarAF } from "../nucleo/automato.js";

export const EXEMPLOS = [
  { nome: "Termina em abb", er: "(a|b)*abb", cadeias: ["abb", "aabb", "babb", "ab", "abba", "ε"] },
  { nome: "a's seguidos de b's", er: "a*b*", cadeias: ["ε", "aaa", "aabbb", "bbb", "aba", "ba"] },
  { nome: "Repetições de ab", er: "(ab)*", cadeias: ["ε", "ab", "abab", "aba", "ba"] },
  { nome: "Número par de a's", er: "(aa)*", cadeias: ["ε", "aa", "aaaa", "a", "aaa"] },
  { nome: "Começa e termina com a", er: "a|a(a|b)*a", cadeias: ["a", "aa", "aba", "abba", "ab", "b"] },
  { nome: "Penúltimo símbolo é 1", er: "(0|1)*1(0|1)", cadeias: ["10", "11", "0110", "01", "1", "100"] },
  { nome: "União com + e concatenação com .", er: "(a+b).c*", cadeias: ["a", "bc", "acc", "c", "ab"] },
  { nome: "Cadeia vazia ou a", er: "ε|a", cadeias: ["ε", "a", "aa"] },
  { nome: "Fechamento da linguagem vazia", er: "∅*", cadeias: ["ε", "a"] },
  { nome: "Linguagem vazia", er: "∅", cadeias: ["ε", "a"] },
];

// ---------- análise sintática ----------

function lerTokens(texto) {
  const tokens = [];
  let pos = 0;
  for (const c of texto) {
    pos++;
    if (c.trim() === "") continue;
    let tipo = "simbolo";
    if (c === "|" || c === "+") tipo = "ou";
    else if (c === ".") tipo = "ponto";
    else if (c === "*") tipo = "estrela";
    else if (c === "(") tipo = "abre";
    else if (c === ")") tipo = "fecha";
    else if (c === EPSILON) tipo = "eps";
    else if (c === VAZIO) tipo = "nada";
    tokens.push({ tipo, texto: c, pos });
  }
  return tokens;
}

// Gramática (da menor para a maior precedência):
//   uniao   -> concat (('|' | '+') concat)*
//   concat  -> fecho ('.'? fecho)*
//   fecho   -> base '*'*
//   base    -> simbolo | ε | ∅ | '(' uniao ')'
export function analisar(texto) {
  const tokens = lerTokens(texto);
  let i = 0;

  const olhar = () => tokens[i];
  const iniciaBase = (t) => t && ["simbolo", "eps", "nada", "abre"].includes(t.tipo);

  function uniao() {
    let no = concat();
    while (olhar() && olhar().tipo === "ou") {
      i++;
      no = { tipo: "uniao", esq: no, dir: concat() };
    }
    return no;
  }

  function concat() {
    let no = fecho();
    while (true) {
      if (olhar() && olhar().tipo === "ponto") i++;
      else if (!iniciaBase(olhar())) return no;
      no = { tipo: "concat", esq: no, dir: fecho() };
    }
  }

  function fecho() {
    let no = base();
    while (olhar() && olhar().tipo === "estrela") {
      i++;
      no = { tipo: "estrela", filho: no };
    }
    return no;
  }

  function base() {
    const t = olhar();
    if (!t) throw new Error("a expressão termina antes do esperado");
    i++;
    if (t.tipo === "simbolo") return { tipo: "simbolo", valor: t.texto };
    if (t.tipo === "eps") return { tipo: "eps" };
    if (t.tipo === "nada") return { tipo: "nada" };
    if (t.tipo === "abre") {
      const dentro = uniao();
      if (!olhar() || olhar().tipo !== "fecha") {
        throw new Error("o parêntese aberto na posição " + t.pos + " não foi fechado");
      }
      i++;
      return dentro;
    }
    throw new Error("'" + t.texto + "' inesperado na posição " + t.pos);
  }

  if (tokens.length === 0) throw new Error("a expressão está vazia");
  const arvore = uniao();
  if (i < tokens.length) {
    const t = tokens[i];
    throw new Error("'" + t.texto + "' inesperado na posição " + t.pos);
  }
  return arvore;
}

// Escreve a ER com todos os parênteses implícitos explícitos
export function agrupamento(no, externo) {
  switch (no.tipo) {
    case "simbolo": return no.valor;
    case "eps": return EPSILON;
    case "nada": return VAZIO;
    case "estrela": return agrupamento(no.filho, false) + "*";
  }
  const op = no.tipo === "uniao" ? " | " : "·";
  const texto = agrupamento(no.esq, false) + op + agrupamento(no.dir, false);
  return externo ? texto : "(" + texto + ")";
}

export function simbolosDaArvore(no, saida) {
  if (no.tipo === "simbolo") saida.add(no.valor);
  if (no.esq) simbolosDaArvore(no.esq, saida);
  if (no.dir) simbolosDaArvore(no.dir, saida);
  if (no.filho) simbolosDaArvore(no.filho, saida);
  return saida;
}

// ---------- construção de Thompson ----------

export function thompson(arvore) {
  let contador = 0;
  const arestas = [];
  const ligar = (de, simb, para) => arestas.push({ de, simb, para });

  function montar(no) {
    if (no.tipo === "concat") {
      const a = montar(no.esq);
      const b = montar(no.dir);
      ligar(a.fim, null, b.ini);
      return { ini: a.ini, fim: b.fim };
    }
    const ini = contador++;
    if (no.tipo === "simbolo" || no.tipo === "eps" || no.tipo === "nada") {
      const fim = contador++;
      if (no.tipo === "simbolo") ligar(ini, no.valor, fim);
      if (no.tipo === "eps") ligar(ini, null, fim);
      return { ini, fim };
    }
    if (no.tipo === "uniao") {
      const a = montar(no.esq);
      const b = montar(no.dir);
      const fim = contador++;
      ligar(ini, null, a.ini);
      ligar(ini, null, b.ini);
      ligar(a.fim, null, fim);
      ligar(b.fim, null, fim);
      return { ini, fim };
    }
    // estrela
    const a = montar(no.filho);
    const fim = contador++;
    ligar(ini, null, a.ini);
    ligar(ini, null, fim);
    ligar(a.fim, null, a.ini);
    ligar(a.fim, null, fim);
    return { ini, fim };
  }

  const partes = montar(arvore);

  // renumera em largura a partir do inicial, para que q0 seja o inicial
  const novoNumero = new Map([[partes.ini, 0]]);
  const fila = [partes.ini];
  while (fila.length) {
    const q = fila.shift();
    for (const a of arestas) {
      if (a.de === q && !novoNumero.has(a.para)) {
        novoNumero.set(a.para, novoNumero.size);
        fila.push(a.para);
      }
    }
  }
  for (let q = 0; q < contador; q++) {
    if (!novoNumero.has(q)) novoNumero.set(q, novoNumero.size);
  }

  const saidas = Array.from({ length: contador }, () => []);
  for (const a of arestas) {
    saidas[novoNumero.get(a.de)].push({ simb: a.simb, para: novoNumero.get(a.para) });
  }
  return { total: contador, inicial: 0, final: novoNumero.get(partes.fim), saidas, numArestas: arestas.length };
}

// AFND-ε de Thompson no modelo comum do núcleo (estados q0, q1, ...)
export function erParaAF(arvore) {
  const t = thompson(arvore);
  const nomes = Array.from({ length: t.total }, (_, q) => "q" + q);
  const transicoes = [];
  t.saidas.forEach((saidas, q) => {
    for (const s of saidas) transicoes.push(["q" + q, s.simb, "q" + s.para]);
  });
  return montarAF({ estados: nomes, inicial: "q0", finais: ["q" + t.final], transicoes });
}
