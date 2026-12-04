import { describe, it, expect } from "vitest";
import * as ed from "../src/af/edicao.js";
import { afVazio, classificar, simular } from "../src/nucleo/automato.js";

describe("edição do AF", () => {
  it("cria, liga, edita e remove", () => {
    let af = afVazio();
    let r = ed.adicionarEstado(af, 100, 100); af = r.af; const q0 = r.id;
    r = ed.adicionarEstado(af, 200, 100); af = r.af; const q1 = r.id;
    expect(af.estados.map((e) => [e.nome, e.inicial])).toEqual([["q0", true], ["q1", false]]);
    af = ed.definirFinal(af, q1, true);
    af = ed.acrescentarAresta(af, q0, q1, ed.lerSimbolos("a, b"));
    af = ed.acrescentarAresta(af, q0, q1, ed.lerSimbolos("a"));
    expect(af.transicoes.length).toBe(2);
    expect(simular(af, ["b"]).aceita).toBe(true);
    af = ed.definirAresta(af, q0, q1, ed.lerSimbolos(""));
    expect(classificar(af).tipo).toBe("AFND");
    expect(simular(af, []).aceita).toBe(true);
    af = ed.definirInicial(af, q1, true);
    expect(af.estados.filter((e) => e.inicial).map((e) => e.nome)).toEqual(["q1"]);
    expect(() => ed.renomearEstado(af, q0, "q1")).toThrow();
    af = ed.renomearEstado(af, q0, "inicio");
    af = ed.removerEstado(af, q1);
    expect(af.estados.map((e) => e.nome)).toEqual(["inicio"]);
    expect(af.transicoes).toEqual([]);
    expect(ed.proximoNome(af)).toBe("q0");
  });
  it("lerSimbolos", () => {
    expect(ed.lerSimbolos("")).toEqual([null]);
    expect(ed.lerSimbolos("a, ε, a,")).toEqual(["a", null]);
  });
});
