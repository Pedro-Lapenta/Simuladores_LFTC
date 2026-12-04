// Exemplos das Aulas 04, 05 e 06
import { montarAF } from "../nucleo/automato.js";

const pos = (nome, x, y) => ({ nome, x, y });

export const EXEMPLOS_AF = [
  {
    nome: "Interruptor (Aula 04)",
    cadeias: ["ligar", "ligar desligar ligar", "ligar desligar", "desligar", "ε"],
    af: () => montarAF({
      estados: [pos("q0", 120, 160), pos("q1", 340, 160)],
      inicial: "q0", finais: ["q1"],
      transicoes: [["q0", "ligar", "q1"], ["q1", "desligar", "q0"]],
    }),
  },
  {
    nome: "Número par de a's e de b's (Aula 04)",
    cadeias: ["ab", "aabb", "aaabbb", "aaaabbbb", "abba", "ε"],
    af: () => montarAF({
      estados: [pos("q0", 120, 100), pos("q1", 340, 100), pos("q2", 120, 280), pos("q3", 340, 280)],
      inicial: "q0", finais: ["q0"],
      transicoes: [
        ["q0", "b", "q1"], ["q1", "b", "q0"], ["q0", "a", "q2"], ["q2", "a", "q0"],
        ["q1", "a", "q3"], ["q3", "a", "q1"], ["q2", "b", "q3"], ["q3", "b", "q2"],
      ],
    }),
  },
  {
    nome: "L1: número de 1's múltiplo de 3 (Aula 04)",
    cadeias: ["000111", "0111111", "111111111", "ε", "011", "00001111", "00001"],
    af: () => montarAF({
      estados: [pos("q0", 120, 180), pos("q1", 320, 180), pos("q2", 220, 330)],
      inicial: "q0", finais: ["q0"],
      transicoes: [
        ["q0", "0", "q0"], ["q0", "1", "q1"], ["q1", "0", "q1"], ["q1", "1", "q2"],
        ["q2", "0", "q2"], ["q2", "1", "q0"],
      ],
    }),
  },
  {
    nome: "L2: contém a subcadeia 001 (Aula 04)",
    cadeias: ["00111", "1001111", "11100111111", "011", "01111", "000"],
    af: () => montarAF({
      estados: [pos("q0", 100, 180), pos("q1", 250, 180), pos("q2", 400, 180), pos("q3", 550, 180)],
      inicial: "q0", finais: ["q3"],
      transicoes: [
        ["q0", "0", "q1"], ["q0", "1", "q0"], ["q1", "0", "q2"], ["q1", "1", "q0"],
        ["q2", "0", "q2"], ["q2", "1", "q3"], ["q3", "0", "q3"], ["q3", "1", "q3"],
      ],
    }),
  },
  {
    nome: "L5: operadores relacionais do Pascal (Aula 04)",
    cadeias: ["<", "<>", "<=", "=", ">", ">=", "=<", "<<"],
    af: () => montarAF({
      estados: [
        pos("q0", 100, 200), pos("q1", 280, 70), pos("q2", 280, 200), pos("q3", 280, 330),
        pos("q4", 460, 330), pos("q5", 460, 150), pos("q6", 460, 250),
      ],
      inicial: "q0", finais: ["q1", "q2", "q3", "q4", "q5", "q6"],
      transicoes: [
        ["q0", "=", "q1"], ["q0", "<", "q2"], ["q0", ">", "q3"],
        ["q3", "=", "q4"], ["q2", "=", "q5"], ["q2", ">", "q6"],
      ],
    }),
  },
  {
    nome: "AFND: termina em 01 (Aula 06)",
    cadeias: ["01", "1101", "0101", "10", "0", "ε"],
    af: () => montarAF({
      estados: [pos("q0", 120, 180), pos("q1", 300, 180), pos("q2", 480, 180)],
      inicial: "q0", finais: ["q2"],
      transicoes: [["q0", "0", "q0"], ["q0", "1", "q0"], ["q0", "0", "q1"], ["q1", "1", "q2"]],
    }),
  },
  {
    nome: "AFND-ε: a*b* (Aula 05)",
    cadeias: ["ε", "aaa", "aabbb", "bbb", "aba", "ba"],
    af: () => montarAF({
      estados: [pos("q0", 140, 180), pos("q1", 360, 180)],
      inicial: "q0", finais: ["q0", "q1"],
      transicoes: [["q0", "a", "q0"], ["q0", null, "q1"], ["q1", "b", "q1"]],
    }),
  },
];
