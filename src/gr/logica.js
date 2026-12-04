// Simulador de Gramáticas Regulares
// Texto -> G = (V, T, P, S) -> classificação (GLD, GLE, GLUD, GLUE) -> derivação / conversão para AF

import { EPSILON, montarAF } from "../nucleo/automato.js";

export const SETA = "→";
const ehVariavel = (c) => /^[A-Z]$/.test(c);
const ehVazio = (c) => c === EPSILON || c === "&";

// ---------- leitura ----------

// Uma variável por linha:  S -> aS | bS | A     (aceita -> ou →; ε, & ou alternativa vazia = ε)
export function lerGramatica(texto, inicialEscolhida) {
  const producoes = [];
  const ordemVars = [];
  texto.split("\n").forEach((linhaBruta, n) => {
    const linha = linhaBruta.trim();
    if (linha === "") return;
    const partes = linha.split(/->|→/);
    if (partes.length !== 2) {
      throw new Error("linha " + (n + 1) + ": use o formato  A → α | β");
    }
    const esq = partes[0].trim();
    if (!ehVariavel(esq)) {
      throw new Error("linha " + (n + 1) + ": o lado esquerdo deve ser uma única variável maiúscula (encontrado '" + esq + "')");
    }
    if (!ordemVars.includes(esq)) ordemVars.push(esq);
    for (const alt of partes[1].split("|")) {
      const simbolos = [...alt.replace(/\s+/g, "")].filter((c) => !ehVazio(c));
      producoes.push({ esq, dir: simbolos });
    }
  });
  if (producoes.length === 0) throw new Error("a gramática não tem produções");

  // remove produções repetidas
  const vistas = new Set();
  const unicas = producoes.filter((p) => {
    const chave = p.esq + SETA + p.dir.join("");
    if (vistas.has(chave)) return false;
    vistas.add(chave);
    return true;
  });

  const V = new Set(ordemVars);
  const T = new Set();
  for (const p of unicas) {
    for (const c of p.dir) (ehVariavel(c) ? V : T).add(c);
  }
  const S = inicialEscolhida && V.has(inicialEscolhida) ? inicialEscolhida : ordemVars[0];
  const semRegras = [...V].filter((v) => !ordemVars.includes(v));
  return {
    V: [...V],
    T: [...T].sort(),
    P: unicas,
    S,
    avisos: semRegras.length ? ["sem produções para: " + semRegras.join(", ") + " (não geram cadeias)"] : [],
  };
}

export const ladoDireito = (dir) => (dir.length ? dir.join("") : EPSILON);
export const mostrarProducao = (p) => p.esq + " " + SETA + " " + ladoDireito(p.dir);

// Agrupa P por variável:  S → aS | bS | A
export function producoesAgrupadas(g) {
  return g.V.filter((v) => g.P.some((p) => p.esq === v)).map(
    (v) => v + " " + SETA + " " + g.P.filter((p) => p.esq === v).map((p) => ladoDireito(p.dir)).join(" | ")
  );
}

// ---------- classificação ----------

// GLD:  A → wB | w      GLE:  A → Bw | w      (unitárias: |w| ≤ 1)
export function classificar(g) {
  let direita = true, esquerda = true, unitaria = true;
  const naoLineares = [];
  const soDireita = [], soEsquerda = [];
  for (const p of g.P) {
    const posVars = p.dir.map((c, i) => (ehVariavel(c) ? i : -1)).filter((i) => i >= 0);
    const terminais = p.dir.length - posVars.length;
    if (terminais > 1) unitaria = false;
    if (posVars.length > 1) {
      naoLineares.push(mostrarProducao(p) + " (mais de uma variável no lado direito)");
      direita = esquerda = false;
      continue;
    }
    if (posVars.length === 0) continue;
    const i = posVars[0];
    const fim = i === p.dir.length - 1, inicio = i === 0;
    if (!fim && !inicio) {
      naoLineares.push(mostrarProducao(p) + " (variável no meio do lado direito)");
      direita = esquerda = false;
      continue;
    }
    if (!fim) { direita = false; soEsquerda.push(mostrarProducao(p)); }
    if (!inicio) { esquerda = false; soDireita.push(mostrarProducao(p)); }
  }

  const tipos = [];
  if (direita) tipos.push(unitaria ? "GLUD" : "GLD");
  if (esquerda) tipos.push(unitaria ? "GLUE" : "GLE");
  const problemas = [...naoLineares];
  if (!direita && !esquerda && naoLineares.length === 0) {
    problemas.push(
      "mistura regras lineares à direita (" + soDireita.join(", ") + ") e à esquerda (" + soEsquerda.join(", ") + ")"
    );
  }
  return { regular: tipos.length > 0, tipos, direita, esquerda, unitaria, problemas };
}

export const NOMES_TIPOS = {
  GLD: "Gramática Linear à Direita",
  GLE: "Gramática Linear à Esquerda",
  GLUD: "Gramática Linear Unitária à Direita",
  GLUE: "Gramática Linear Unitária à Esquerda",
};

// ---------- derivação ----------

// Variáveis que derivam ε
function anulaveis(g) {
  const nulas = new Set();
  let mudou = true;
  while (mudou) {
    mudou = false;
    for (const p of g.P) {
      if (!nulas.has(p.esq) && p.dir.every((c) => nulas.has(c))) {
        nulas.add(p.esq);
        mudou = true;
      }
    }
  }
  return nulas;
}

// Menor tamanho possível da cadeia gerada a partir da forma sentencial
const tamanhoMinimo = (forma, nulas) => forma.reduce((n, c) => n + (ehVariavel(c) && nulas.has(c) ? 0 : 1), 0);

// Expande a variável mais à esquerda da forma com cada produção
function* expandir(g, forma) {
  const i = forma.findIndex(ehVariavel);
  if (i < 0) return;
  for (const p of g.P) {
    if (p.esq === forma[i]) yield { forma: [...forma.slice(0, i), ...p.dir, ...forma.slice(i + 1)], regra: p };
  }
}

// Prefixo antes da primeira variável e sufixo depois da última precisam bater com w
function compativel(forma, w) {
  let i = 0;
  while (i < forma.length && !ehVariavel(forma[i])) {
    if (forma[i] !== w[i]) return false;
    i++;
  }
  if (i === forma.length) return forma.length === w.length;
  let j = forma.length - 1, k = w.length - 1;
  while (!ehVariavel(forma[j])) {
    if (k < i || forma[j] !== w[k]) return false;
    j--; k--;
  }
  return true;
}

// Busca em largura de uma derivação mais à esquerda S ⇒* w.
// Para gramáticas lineares o espaço de busca é finito; para as demais há um limite.
export function derivar(g, w) {
  const LIMITE = 50000;
  const nulas = anulaveis(g);
  const inicio = [g.S];
  const visitados = new Map([[inicio.join(""), null]]);
  const fila = [inicio];
  let explorados = 0;
  while (fila.length) {
    const forma = fila.shift();
    if (forma.join("") === w.join("") && !forma.some(ehVariavel)) {
      const passos = [];
      let chave = forma.join("");
      let atual = { forma, regra: null };
      while (atual) {
        passos.unshift(atual);
        const anterior = visitados.get(chave);
        if (!anterior) break;
        atual = { forma: anterior.forma, regra: null };
        passos[0].regra = anterior.regra;
        chave = anterior.forma.join("");
      }
      return { aceita: true, passos, motivo: "" };
    }
    if (++explorados > LIMITE) {
      return { aceita: false, passos: [], motivo: "busca interrompida após " + LIMITE + " formas sentenciais", cortada: true };
    }
    for (const { forma: nova, regra } of expandir(g, forma)) {
      const chave = nova.join("");
      if (visitados.has(chave)) continue;
      if (tamanhoMinimo(nova, nulas) > w.length || !compativel(nova, w)) continue;
      visitados.set(chave, { forma, regra });
      fila.push(nova);
    }
  }
  const fora = w.filter((c) => !g.T.includes(c));
  if (fora.length) return { aceita: false, passos: [], motivo: "'" + fora[0] + "' não pertence a T" };
  return { aceita: false, passos: [], motivo: "nenhuma derivação de " + g.S + " gera a cadeia" };
}

// Árvore de derivação a partir da sequência de passos (sempre expande a variável mais à esquerda)
export function arvoreDeDerivacao(passos) {
  if (!passos.length) return null;
  const raiz = { rotulo: passos[0].forma[0], filhos: [] };
  let folhasAbertas = [raiz];
  for (const passo of passos.slice(1)) {
    const no = folhasAbertas.shift();
    const dir = passo.regra.dir;
    no.filhos = dir.length ? dir.map((c) => ({ rotulo: c, filhos: [] })) : [{ rotulo: EPSILON, filhos: [] }];
    folhasAbertas = [...no.filhos.filter((f) => ehVariavel(f.rotulo)), ...folhasAbertas];
  }
  return raiz;
}

// Cadeias de L(G) com até tamanhoMax símbolos, por tamanho e depois em ordem alfabética
export function cadeiasGeradas(g, tamanhoMax) {
  const LIMITE_CADEIAS = 300, LIMITE_FORMAS = 30000;
  const nulas = anulaveis(g);
  const aceitas = new Set();
  const visitados = new Set([g.S]);
  const fila = [[g.S]];
  let cortada = false;
  while (fila.length) {
    if (visitados.size > LIMITE_FORMAS) { cortada = true; break; }
    const forma = fila.shift();
    if (!forma.some(ehVariavel)) {
      aceitas.add(forma.join(""));
      continue;
    }
    for (const { forma: nova } of expandir(g, forma)) {
      const chave = nova.join("");
      if (visitados.has(chave) || tamanhoMinimo(nova, nulas) > tamanhoMax) continue;
      // terminais nunca somem: se já passaram do limite a forma não serve
      if (nova.filter((c) => !ehVariavel(c)).length > tamanhoMax) continue;
      visitados.add(chave);
      fila.push(nova);
    }
  }
  const lista = [...aceitas].sort((a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0));
  if (lista.length > LIMITE_CADEIAS) return { aceitas: lista.slice(0, LIMITE_CADEIAS), cortada: true };
  return { aceitas: lista, cortada };
}

// ---------- conversão GR -> AF ----------

// GLD:  estados = variáveis + qf (final); A → a1..ak B  vira o caminho A -a1-> ... -ak-> B
//       A → w  vai para qf;  A → B  vira transição ε.
// GLE:  novo inicial qi; S é final;  A → B a1..ak  vira B -a1-> ... -ak-> A;  A → w  sai de qi.
export function grParaAF(g) {
  const tipo = classificar(g);
  if (!tipo.regular) throw new Error("só é possível converter gramáticas regulares (GLD ou GLE)");

  const nomes = new Set(g.V);
  const novoNome = (base) => {
    let n = 1;
    while (nomes.has(base + n)) n++;
    nomes.add(base + n);
    return base + n;
  };
  const estados = [...g.V];
  const transicoes = [];
  const caminho = (de, simbolos, para, prefixo) => {
    if (simbolos.length === 0) {
      transicoes.push([de, null, para]);
      return;
    }
    let atual = de;
    simbolos.forEach((c, i) => {
      const proximo = i === simbolos.length - 1 ? para : novoNome(prefixo);
      if (proximo !== para) estados.push(proximo);
      transicoes.push([atual, c, proximo]);
      atual = proximo;
    });
  };

  if (tipo.direita) {
    const final = nomes.has("qf") ? novoNome("qf") : (nomes.add("qf"), "qf");
    estados.push(final);
    for (const p of g.P) {
      const ultimo = p.dir[p.dir.length - 1];
      if (ultimo && ehVariavel(ultimo)) caminho(p.esq, p.dir.slice(0, -1), ultimo, p.esq);
      else caminho(p.esq, p.dir, final, p.esq);
    }
    return { af: montarAF({ estados, inicial: g.S, finais: [final], transicoes }), tipo: "GLD" };
  }

  const inicial = nomes.has("qi") ? novoNome("qi") : (nomes.add("qi"), "qi");
  estados.unshift(inicial);
  for (const p of g.P) {
    const primeiro = p.dir[0];
    if (primeiro && ehVariavel(primeiro)) caminho(primeiro, p.dir.slice(1), p.esq, p.esq);
    else caminho(inicial, p.dir, p.esq, p.esq);
  }
  return { af: montarAF({ estados, inicial, finais: [g.S], transicoes }), tipo: "GLE" };
}
