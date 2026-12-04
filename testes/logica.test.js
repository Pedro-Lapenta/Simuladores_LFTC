import { describe, it, expect } from "vitest";
import * as A from "../src/nucleo/automato.js";
import { analisar, erParaAF, EXEMPLOS } from "../src/er/logica.js";
import * as G from "../src/gr/logica.js";
import { EXEMPLOS_GR } from "../src/gr/exemplos.js";
import { EXEMPLOS_AF } from "../src/af/exemplos.js";

const aceita = (af, texto) => A.simular(af, A.tokenizar(texto, A.alfabeto(af))).aceita;
const exAF = (parte) => EXEMPLOS_AF.find((e) => e.nome.includes(parte)).af();
const gr = (parte) => G.lerGramatica(EXEMPLOS_GR.find((e) => e.nome.includes(parte)).texto);
const formas = (r) => r.passos.map((p) => p.forma.join("") || "ε");

describe("ER (porta do sim_ER)", () => {
  const casos = {
    "(a|b)*abb": { sim: ["abb", "aabb", "babb"], nao: ["ab", "abba", ""] },
    "a*b*": { sim: ["", "aaa", "aabbb", "bbb"], nao: ["aba", "ba"] },
    "(aa)*": { sim: ["", "aa", "aaaa"], nao: ["a", "aaa"] },
    "(a+b).c*": { sim: ["a", "bc", "acc"], nao: ["c", "ab"] },
    "∅*": { sim: [""], nao: ["a"] },
    "∅": { sim: [], nao: [""] },
  };
  for (const [er, { sim, nao }] of Object.entries(casos)) {
    it(er, () => {
      const af = erParaAF(analisar(er));
      for (const w of sim) expect(A.simular(af, [...w]).aceita, w).toBe(true);
      for (const w of nao) expect(A.simular(af, [...w]).aceita, w).toBe(false);
    });
  }
  it("todos os exemplos compilam", () => {
    for (const ex of EXEMPLOS) expect(() => erParaAF(analisar(ex.er))).not.toThrow();
  });
});

describe("AF", () => {
  it("paridade de a e b", () => {
    const af = exAF("par de a");
    expect(A.classificar(af).tipo).toBe("AFD");
    expect(A.classificar(af).total).toBe(true);
    expect(aceita(af, "aabb")).toBe(true);
    expect(aceita(af, "abba")).toBe(true);
    expect(aceita(af, "aab")).toBe(false);
    expect(aceita(af, "ε")).toBe(true);
  });
  it("L2 contém 001", () => {
    const af = exAF("001");
    expect(aceita(af, "1001111")).toBe(true);
    expect(aceita(af, "000")).toBe(false);
  });
  it("AFND termina em 01", () => {
    const af = exAF("termina em 01");
    const c = A.classificar(af);
    expect(c.tipo).toBe("AFND");
    expect(c.motivos[0]).toBe("δ(q0, 0) = {q0, q1}");
    expect(aceita(af, "1101")).toBe(true);
    expect(aceita(af, "10")).toBe(false);
    const r = A.simular(af, [..."01"]);
    expect(A.nomeConjunto(af, r.passos[1].ativos)).toBe("{q0, q1}");
  });
  it("AFND-ε e fecho", () => {
    const af = exAF("AFND-ε");
    expect(A.classificar(af).tipo).toBe("AFND");
    expect(A.fechoEpsilon(af, ["s0"]).estados.size).toBe(2);
    expect(aceita(af, "aabbb")).toBe(true);
    expect(aceita(af, "aba")).toBe(false);
  });
  it("símbolos com mais de um caractere", () => {
    const af = exAF("Interruptor");
    expect(A.tokenizar("ligardesligarligar", A.alfabeto(af))).toEqual(["ligar", "desligar", "ligar"]);
    expect(aceita(af, "ligar desligar ligar")).toBe(true);
    expect(aceita(af, "ligar desligar")).toBe(false);
  });
  it("símbolo fora de Σ e cadeias de L", () => {
    const af = exAF("par de a");
    expect(A.simular(af, ["c"]).motivo).toMatch("não pertence a Σ");
    expect(A.cadeiasAceitas(af, 2).aceitas).toEqual(["", "aa", "bb"]);
  });
  it("exportar/importar preserva", () => {
    const af = exAF("L5");
    expect(A.validarAF(JSON.parse(JSON.stringify(af)))).toEqual(af);
    expect(() => A.validarAF({ estados: [] })).toThrow();
  });
});

describe("GR", () => {
  it("classificação dos exemplos de a(ba)*", () => {
    expect(G.classificar(gr("a(ba)* — GLD")).tipos).toEqual(["GLD"]);
    expect(G.classificar(gr("a(ba)* — GLE")).tipos).toEqual(["GLE"]);
    expect(G.classificar(gr("a(ba)* — GLUD")).tipos).toEqual(["GLUD"]);
    expect(G.classificar(gr("a(ba)* — GLUE")).tipos).toEqual(["GLUE"]);
    const nr = G.classificar(gr("Não é regular"));
    expect(nr.regular).toBe(false);
    expect(nr.problemas[0]).toMatch("S → AB");
    expect(G.classificar(G.lerGramatica("S → aA\nA → Sb | b")).problemas[0]).toMatch("mistura");
  });
  it("derivação de babb (Aula 03)", () => {
    const r = G.derivar(gr("(a|b)*(aa|bb)"), [..."babb"]);
    expect(formas(r)).toEqual(["S", "bS", "baS", "baA", "babb"]);
  });
  it("derivação de ababa na GLE e GLD", () => {
    expect(formas(G.derivar(gr("a(ba)* — GLE"), [..."ababa"]))).toEqual(["S", "Sba", "Sbaba", "ababa"]);
    expect(formas(G.derivar(gr("a(ba)* — GLD"), [..."ababa"]))).toEqual(["S", "aA", "abaA", "ababaA", "ababa"]);
    expect(G.derivar(gr("a(ba)* — GLD"), [..."abab"]).aceita).toBe(false);
  });
  it("derivação em gramática não regular (abb)", () => {
    const r = G.derivar(gr("Não é regular"), [..."abb"]);
    expect(r.aceita).toBe(true);
    const arv = G.arvoreDeDerivacao(r.passos);
    expect(arv.rotulo).toBe("S");
    expect(arv.filhos.map((f) => f.rotulo)).toEqual(["A", "B"]);
  });
  it("GR → AF aceita o mesmo que a gramática", () => {
    for (const ex of EXEMPLOS_GR) {
      const g = G.lerGramatica(ex.texto);
      if (!G.classificar(g).regular) continue;
      const { af } = G.grParaAF(g);
      const cadeiasG = G.cadeiasGeradas(g, 6).aceitas;
      const cadeiasA = A.cadeiasAceitas(af, 6).aceitas;
      expect(cadeiasA, ex.nome).toEqual(cadeiasG);
      expect(cadeiasG.length, ex.nome).toBeGreaterThan(0);
    }
  });
  it("cadeias geradas", () => {
    expect(G.cadeiasGeradas(gr("a(ba)* — GLUE"), 5).aceitas).toEqual(["a", "aba", "ababa"]);
  });
});
