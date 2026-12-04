// Núcleo comum dos simuladores: modelo de autômato finito (AFD / AFND / AFND-ε)
// e os algoritmos de simulação por conjuntos de estados.
//
// Modelo:
//   { estados: [{ id, nome, x, y, inicial, final }],
//     transicoes: [{ id, de, para, simbolo }] }      simbolo === null  ->  ε

export const EPSILON = "ε";
export const VAZIO = "∅";

let contadorIds = 0;
export const novoId = (prefixo) => prefixo + Date.now().toString(36) + "_" + (contadorIds++).toString(36);

export const afVazio = () => ({ estados: [], transicoes: [] });

export const mostrarCadeia = (texto) => (texto === "" ? EPSILON : texto);
export const mostrarSimbolo = (s) => (s === null ? EPSILON : s);

// Monta um AF a partir de uma descrição compacta (usada em exemplos e conversões).
//   estados: ["q0", "q1"] ou [{ nome, x, y }]
//   transicoes: [["q0", "a", "q1"], ["q1", null, "q0"]]   (null ou "ε" = transição vazia)
export function montarAF({ estados, inicial, finais = [], transicoes = [] }) {
  const porNome = new Map();
  const lista = estados.map((e, i) => {
    const desc = typeof e === "string" ? { nome: e } : e;
    const estado = {
      id: "s" + i,
      nome: desc.nome,
      x: desc.x ?? 0,
      y: desc.y ?? 0,
      inicial: desc.nome === inicial,
      final: finais.includes(desc.nome),
    };
    porNome.set(desc.nome, estado);
    return estado;
  });
  const vistas = new Set();
  const trans = [];
  for (const [de, simb, para] of transicoes) {
    const simbolo = simb === null || simb === EPSILON || simb === "" ? null : simb;
    const chave = de + "\u0000" + simbolo + "\u0000" + para;
    if (vistas.has(chave)) continue;
    vistas.add(chave);
    trans.push({ id: "t" + trans.length, de: porNome.get(de).id, para: porNome.get(para).id, simbolo });
  }
  const af = { estados: lista, transicoes: trans };
  const temPosicao = estados.some((e) => typeof e !== "string" && e.x !== undefined);
  return temPosicao ? af : layoutAutomatico(af);
}

// ---------- consultas ----------

export const estadoPorId = (af, id) => af.estados.find((e) => e.id === id);
export const iniciais = (af) => af.estados.filter((e) => e.inicial);

export function alfabeto(af) {
  const simbolos = new Set();
  for (const t of af.transicoes) if (t.simbolo !== null) simbolos.add(t.simbolo);
  return [...simbolos].sort();
}

export const temEpsilon = (af) => af.transicoes.some((t) => t.simbolo === null);

// Nome de um conjunto de estados, na ordem em que os estados foram criados
export function nomeConjunto(af, ids) {
  if (ids.size === 0) return VAZIO;
  const nomes = af.estados.filter((e) => ids.has(e.id)).map((e) => e.nome);
  return "{" + nomes.join(", ") + "}";
}

// Problemas que impedem a simulação
export function errosDoAF(af) {
  const erros = [];
  if (af.estados.length === 0) erros.push("o autômato não tem estados");
  else {
    const ini = iniciais(af);
    if (ini.length === 0) erros.push("nenhum estado inicial definido");
    if (ini.length > 1) erros.push("há mais de um estado inicial");
  }
  return erros;
}

// AFD: sem transições ε e no máximo um destino para cada (estado, símbolo).
// Também informa se a função de transição é total.
export function classificar(af) {
  const motivos = [];
  for (const t of af.transicoes) {
    if (t.simbolo === null) {
      const e = estadoPorId(af, t.de);
      if (!motivos.some((m) => m.startsWith("transição ε saindo de " + e.nome))) {
        motivos.push("transição ε saindo de " + e.nome);
      }
    }
  }
  const sigma = alfabeto(af);
  const faltando = [];
  for (const e of af.estados) {
    for (const a of sigma) {
      const destinos = af.transicoes.filter((t) => t.de === e.id && t.simbolo === a);
      if (destinos.length > 1) {
        const nomes = destinos.map((t) => estadoPorId(af, t.para).nome);
        motivos.push("δ(" + e.nome + ", " + a + ") = {" + nomes.join(", ") + "}");
      }
      if (destinos.length === 0) faltando.push("δ(" + e.nome + ", " + a + ")");
    }
  }
  return {
    tipo: motivos.length ? "AFND" : "AFD",
    motivos,
    total: faltando.length === 0,
    faltando,
  };
}

// ---------- simulação ----------

export function fechoEpsilon(af, ids) {
  const resultado = new Set(ids);
  const pilha = [...ids];
  const usadas = new Set();
  while (pilha.length) {
    const q = pilha.pop();
    for (const t of af.transicoes) {
      if (t.de === q && t.simbolo === null) {
        usadas.add(t.id);
        if (!resultado.has(t.para)) {
          resultado.add(t.para);
          pilha.push(t.para);
        }
      }
    }
  }
  return { estados: resultado, usadas };
}

export function transitar(af, ativos, simbolo) {
  const destino = new Set();
  const usadas = new Set();
  for (const t of af.transicoes) {
    if (ativos.has(t.de) && t.simbolo === simbolo) {
      destino.add(t.para);
      usadas.add(t.id);
    }
  }
  const fecho = fechoEpsilon(af, destino);
  for (const id of fecho.usadas) usadas.add(id);
  return { estados: fecho.estados, usadas };
}

const algumFinal = (af, ativos) => af.estados.some((e) => e.final && ativos.has(e.id));

// Simula o AF sobre uma lista de símbolos.
// passos[k] = configuração depois de ler k símbolos (passos[0] = fecho-ε do inicial).
// sigma pode ser maior que os símbolos usados nas transições (ex.: Σ informado no simulador de ER).
export function simular(af, simbolos, sigma = alfabeto(af)) {
  const erros = errosDoAF(af);
  if (erros.length) return { aceita: false, passos: [], motivo: erros[0] };

  const inicio = fechoEpsilon(af, [iniciais(af)[0].id]);
  let ativos = inicio.estados;
  const passos = [{ lidos: 0, ativos, usadas: inicio.usadas }];
  for (let k = 0; k < simbolos.length; k++) {
    const c = simbolos[k];
    if (!sigma.includes(c)) {
      return { aceita: false, passos, motivo: "'" + c + "' (posição " + (k + 1) + ") não pertence a Σ" };
    }
    const passo = transitar(af, ativos, c);
    ativos = passo.estados;
    passos.push({ lidos: k + 1, ativos, usadas: passo.usadas });
    if (ativos.size === 0) {
      return { aceita: false, passos, motivo: "nenhuma transição ao ler '" + c + "' na posição " + (k + 1) };
    }
  }
  if (algumFinal(af, ativos)) return { aceita: true, passos, motivo: "" };
  return { aceita: false, passos, motivo: "a leitura terminou sem estado final ativo" };
}

// Separa a cadeia digitada em símbolos de Σ.
// Σ só com símbolos de um caractere: cada caractere é um símbolo (espaços ignorados).
// Σ com símbolos maiores (ex.: "ligar"): separa por espaço/vírgula, ou pelo maior símbolo que casa.
export function tokenizar(texto, sigma) {
  const limpo = texto.trim();
  if (limpo === "" || limpo === EPSILON) return [];
  const multiplos = sigma.some((s) => [...s].length > 1);
  if (!multiplos) return [...limpo.replace(/\s+/g, "")];
  if (/[\s,]/.test(limpo)) return limpo.split(/[\s,]+/).filter(Boolean);
  const ordenados = [...sigma].sort((a, b) => b.length - a.length);
  const simbolos = [];
  let i = 0;
  while (i < limpo.length) {
    const achado = ordenados.find((s) => limpo.startsWith(s, i));
    const s = achado ?? [...limpo.slice(i)][0];
    simbolos.push(s);
    i += s.length;
  }
  return simbolos;
}

export const juntarSimbolos = (simbolos, sigma) =>
  sigma.some((s) => [...s].length > 1) ? simbolos.join(" ") : simbolos.join("");

// Cadeias aceitas em ordem de tamanho e depois alfabética
export function cadeiasAceitas(af, tamanhoMax) {
  const LIMITE = 300;
  const aceitas = [];
  if (errosDoAF(af).length) return { aceitas, cortada: false };
  const sigma = alfabeto(af);
  let camada = [{ simbolos: [], ativos: fechoEpsilon(af, [iniciais(af)[0].id]).estados }];
  for (let tam = 0; tam <= tamanhoMax; tam++) {
    for (const item of camada) {
      if (algumFinal(af, item.ativos)) {
        aceitas.push(juntarSimbolos(item.simbolos, sigma));
        if (aceitas.length >= LIMITE) return { aceitas, cortada: true };
      }
    }
    if (tam === tamanhoMax) break;
    const seguinte = [];
    for (const item of camada) {
      for (const c of sigma) {
        const { estados } = transitar(af, item.ativos, c);
        if (estados.size) seguinte.push({ simbolos: [...item.simbolos, c], ativos: estados });
      }
    }
    if (seguinte.length > 20000) return { aceitas, cortada: true };
    camada = seguinte;
  }
  return { aceitas, cortada: false };
}

// Tabela de transição: linhas = estados, colunas = Σ (+ ε se houver)
export function tabelaDelta(af) {
  const colunas = [...alfabeto(af)];
  if (temEpsilon(af)) colunas.push(null);
  const linhas = af.estados.map((e) => ({
    estado: e,
    celulas: colunas.map((c) => {
      const destinos = new Set(af.transicoes.filter((t) => t.de === e.id && t.simbolo === c).map((t) => t.para));
      return destinos;
    }),
  }));
  return { colunas, linhas };
}

// ---------- layout ----------

// Coluna de cada estado = distância a partir do inicial; estados da mesma coluna empilhados.
export function layoutAutomatico(af, { larg = 110, alt = 80, margem = 70 } = {}) {
  if (af.estados.length === 0) return af;
  const ids = af.estados.map((e) => e.id);
  const coluna = new Map();
  const ini = af.estados.find((e) => e.inicial) ?? af.estados[0];
  coluna.set(ini.id, 0);
  const fila = [ini.id];
  while (fila.length) {
    const q = fila.shift();
    for (const t of af.transicoes) {
      if (t.de === q && !coluna.has(t.para)) {
        coluna.set(t.para, coluna.get(q) + 1);
        fila.push(t.para);
      }
    }
  }
  const maior = Math.max(...coluna.values());
  for (const id of ids) if (!coluna.has(id)) coluna.set(id, maior + 1);

  const porColuna = [];
  for (const id of ids) (porColuna[coluna.get(id)] ||= []).push(id);
  const maxLinhas = Math.max(...porColuna.map((c) => (c ? c.length : 0)));

  const pos = new Map();
  porColuna.forEach((lista, c) => {
    if (!lista) return;
    const desloca = ((maxLinhas - lista.length) * alt) / 2;
    lista.forEach((id, linha) => pos.set(id, { x: margem + c * larg, y: margem + desloca + linha * alt }));
  });
  return { ...af, estados: af.estados.map((e) => ({ ...e, ...pos.get(e.id) })) };
}

// ---------- persistência ----------

export function validarAF(dados) {
  if (!dados || !Array.isArray(dados.estados) || !Array.isArray(dados.transicoes)) {
    throw new Error("o arquivo não descreve um autômato (faltam 'estados' ou 'transicoes')");
  }
  const ids = new Set();
  const estados = dados.estados.map((e, i) => {
    if (typeof e.id !== "string" || typeof e.nome !== "string") throw new Error("estado " + (i + 1) + " inválido");
    ids.add(e.id);
    return { id: e.id, nome: e.nome, x: Number(e.x) || 0, y: Number(e.y) || 0, inicial: !!e.inicial, final: !!e.final };
  });
  const transicoes = dados.transicoes.map((t, i) => {
    if (!ids.has(t.de) || !ids.has(t.para)) throw new Error("transição " + (i + 1) + " liga estados inexistentes");
    const simbolo = t.simbolo === null || t.simbolo === undefined || t.simbolo === EPSILON ? null : String(t.simbolo);
    return { id: typeof t.id === "string" ? t.id : "t" + i, de: t.de, para: t.para, simbolo };
  });
  return { estados, transicoes };
}
