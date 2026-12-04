// Operações de edição do autômato (todas puras: recebem o AF e devolvem um novo)

import { EPSILON, novoId } from "../nucleo/automato.js";

export function proximoNome(af) {
  const usados = new Set(af.estados.map((e) => e.nome));
  let n = 0;
  while (usados.has("q" + n)) n++;
  return "q" + n;
}

export function adicionarEstado(af, x, y, id = novoId("e")) {
  const estado = {
    id,
    nome: proximoNome(af),
    x: Math.round(x),
    y: Math.round(y),
    inicial: af.estados.length === 0,
    final: false,
  };
  return { af: { ...af, estados: [...af.estados, estado] }, id: estado.id };
}

export const moverEstado = (af, id, x, y) => ({
  ...af,
  estados: af.estados.map((e) => (e.id === id ? { ...e, x: Math.round(Math.max(30, x)), y: Math.round(Math.max(30, y)) } : e)),
});

export const removerEstado = (af, id) => ({
  estados: af.estados.filter((e) => e.id !== id),
  transicoes: af.transicoes.filter((t) => t.de !== id && t.para !== id),
});

// Só pode haver um estado inicial: marcar um desmarca o anterior
export const definirInicial = (af, id, valor) => ({
  ...af,
  estados: af.estados.map((e) => ({ ...e, inicial: e.id === id ? valor : valor ? false : e.inicial })),
});

export const definirFinal = (af, id, valor) => ({
  ...af,
  estados: af.estados.map((e) => (e.id === id ? { ...e, final: valor } : e)),
});

export function renomearEstado(af, id, nome) {
  const limpo = nome.trim();
  if (limpo === "") throw new Error("o nome não pode ser vazio");
  if (af.estados.some((e) => e.id !== id && e.nome === limpo)) throw new Error("já existe um estado " + limpo);
  return { ...af, estados: af.estados.map((e) => (e.id === id ? { ...e, nome: limpo } : e)) };
}

// "a, b, ε"  ->  ["a", "b", null].  Campo vazio = ε.
export function lerSimbolos(texto) {
  const partes = texto.split(",").map((s) => s.trim()).filter((p) => p !== "");
  if (partes.length === 0) return [null];
  const simbolos = [];
  for (const p of partes) {
    const s = p === EPSILON || p === "&" ? null : p;
    if (!simbolos.includes(s)) simbolos.push(s);
  }
  return simbolos;
}

export const simbolosDaAresta = (af, de, para) =>
  af.transicoes.filter((t) => t.de === de && t.para === para).map((t) => (t.simbolo === null ? EPSILON : t.simbolo));

// Substitui todas as transições de -> para pelos símbolos informados
export function definirAresta(af, de, para, simbolos) {
  const outras = af.transicoes.filter((t) => !(t.de === de && t.para === para));
  const novas = simbolos.map((simbolo) => ({ id: novoId("t"), de, para, simbolo }));
  return { ...af, transicoes: [...outras, ...novas] };
}

// Acrescenta símbolos a de -> para, sem duplicar os que já existem
export function acrescentarAresta(af, de, para, simbolos) {
  const existentes = af.transicoes.filter((t) => t.de === de && t.para === para).map((t) => t.simbolo);
  const novas = simbolos.filter((s) => !existentes.includes(s)).map((simbolo) => ({ id: novoId("t"), de, para, simbolo }));
  return { ...af, transicoes: [...af.transicoes, ...novas] };
}

export const removerAresta = (af, de, para) => ({
  ...af,
  transicoes: af.transicoes.filter((t) => !(t.de === de && t.para === para)),
});
