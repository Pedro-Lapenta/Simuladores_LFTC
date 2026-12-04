// Diagrama de estados em SVG.
// Modo leitura (ER, GR -> AF) ou modo editor (recebe callbacks do EditorAF).

import { forwardRef, useId } from "react";
import { EPSILON } from "../nucleo/automato.js";

export const RAIO = 22;

const naBorda = (centro, alvo, r) => {
  const dx = alvo.x - centro.x, dy = alvo.y - centro.y;
  const d = Math.hypot(dx, dy) || 1;
  return { x: centro.x + (dx / d) * r, y: centro.y + (dy / d) * r };
};

// distância do ponto c ao segmento ab
function distSegmento(c, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(a.x + t * dx - c.x, a.y + t * dy - c.y);
}

// Agrupa transições com mesma origem e destino ("a,b") e calcula a geometria de cada aresta
export function geometriaArestas(af) {
  const pos = new Map(af.estados.map((e) => [e.id, e]));
  const grupos = new Map();
  for (const t of af.transicoes) {
    const chave = t.de + ">" + t.para;
    if (!grupos.has(chave)) grupos.set(chave, { de: t.de, para: t.para, simbolos: [], ids: [] });
    const g = grupos.get(chave);
    g.simbolos.push(t.simbolo === null ? EPSILON : t.simbolo);
    g.ids.push(t.id);
  }

  const arestas = [];
  for (const g of grupos.values()) {
    const a = pos.get(g.de), b = pos.get(g.para);
    if (!a || !b) continue;
    const rotulo = g.simbolos.join(",");
    if (g.de === g.para) {
      // laço acima do estado
      const p0 = { x: a.x - RAIO * 0.6, y: a.y - RAIO * 0.8 };
      const p1 = { x: a.x + RAIO * 0.6, y: a.y - RAIO * 0.8 };
      const d = `M${p0.x},${p0.y} C${a.x - 34},${a.y - 78} ${a.x + 34},${a.y - 78} ${p1.x},${p1.y - 2}`;
      arestas.push({ ...g, rotulo, d, texto: { x: a.x, y: a.y - 70 } });
      continue;
    }
    const dx = b.x - a.x, dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 1;
    const normal = { x: dy / dist, y: -dx / dist };
    const meio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const outros = af.estados.filter((e) => e.id !== g.de && e.id !== g.para);
    const controlePara = (c) => ({ x: meio.x + normal.x * c * 2, y: meio.y + normal.y * c * 2 });
    // quantos pontos da curva passam por cima de outros estados
    const colisoes = (c) => {
      const k = controlePara(c);
      let n = 0;
      for (let i = 1; i < 12; i++) {
        const t = i / 12, u = 1 - t;
        const p = { x: u * u * a.x + 2 * u * t * k.x + t * t * b.x, y: u * u * a.y + 2 * u * t * k.y + t * t * b.y };
        n += outros.filter((e) => Math.hypot(e.x - p.x, e.y - p.y) < RAIO + 8).length;
      }
      return n;
    };
    let curva = 0;
    if (grupos.has(g.para + ">" + g.de)) curva = 26;
    else if (colisoes(0) > 0) {
      // reta bloqueada: escolhe a curvatura (para um lado ou outro) com menos colisões
      const base = 34 + Math.min(40, dist / 10);
      const candidatos = [base, -base, base * 1.7, -base * 1.7, base * 2.5, -base * 2.5];
      curva = candidatos.reduce((melhor, c) => (colisoes(c) < colisoes(melhor) ? c : melhor), candidatos[0]);
    }
    const controle = controlePara(curva);
    const alvoA = curva ? controle : b, alvoB = curva ? controle : a;
    const p0 = naBorda(a, alvoA, RAIO);
    const p1 = naBorda(b, alvoB, RAIO + 2);
    const topo = {
      x: 0.25 * p0.x + 0.5 * controle.x + 0.25 * p1.x,
      y: 0.25 * p0.y + 0.5 * controle.y + 0.25 * p1.y,
    };
    const texto = { x: topo.x + normal.x * 11, y: topo.y + normal.y * 11 + 4 };
    const d = curva
      ? `M${p0.x},${p0.y} Q${controle.x},${controle.y} ${p1.x},${p1.y}`
      : `M${p0.x},${p0.y} L${p1.x},${p1.y}`;
    arestas.push({ ...g, rotulo, d, texto });
  }
  return arestas;
}

export function limites(af, arestas = geometriaArestas(af)) {
  if (af.estados.length === 0) return { minX: 0, minY: 0, maxX: 200, maxY: 100 };
  const xs = af.estados.map((e) => e.x), ys = af.estados.map((e) => e.y);
  // rótulos ficam no ponto mais afastado de cada curva
  const tx = arestas.map((a) => a.texto.x), ty = arestas.map((a) => a.texto.y);
  return {
    minX: Math.min(Math.min(...xs) - RAIO - 45, ...tx.map((x) => x - 20)),
    minY: Math.min(Math.min(...ys) - RAIO - 60, ...ty.map((y) => y - 20)),
    maxX: Math.max(Math.max(...xs) + RAIO + 35, ...tx.map((x) => x + 20)),
    maxY: Math.max(Math.max(...ys) + RAIO + 35, ...ty.map((y) => y + 15)),
  };
}

const DiagramaAF = forwardRef(function DiagramaAF(
  {
    af,
    ativos = new Set(),
    usadas = new Set(),
    selecao = null,
    caixa, // { x, y, largura, altura } — se omitida, ajusta ao conteúdo
    linhaTemporaria = null, // { de, x, y } enquanto arrasta uma nova transição
    eventos = {},
    className = "",
    ...resto
  },
  ref
) {
  const idBase = useId().replace(/[^a-zA-Z0-9]/g, "");
  const seta = "seta" + idBase, setaUsada = "setaUsada" + idBase;
  const arestas = geometriaArestas(af);
  const lim = limites(af, arestas);
  const vb = caixa ?? { x: lim.minX, y: lim.minY, largura: lim.maxX - lim.minX, altura: lim.maxY - lim.minY };
  const ini = af.estados.find((e) => e.inicial);
  const origemLinha = linhaTemporaria && af.estados.find((e) => e.id === linhaTemporaria.de);

  return (
    <svg
      ref={ref}
      className={"diagrama " + className}
      viewBox={`${vb.x} ${vb.y} ${vb.largura} ${vb.altura}`}
      width={caixa ? "100%" : vb.largura}
      height={caixa ? undefined : vb.altura}
      onPointerDown={eventos.fundoPointerDown}
      onPointerMove={eventos.pointerMove}
      onPointerUp={eventos.pointerUp}
      onPointerCancel={eventos.pointerCancel}
      onContextMenu={(e) => e.preventDefault()}
      {...resto}
    >
      <defs>
        <marker id={seta} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" className="ponta" />
        </marker>
        <marker id={setaUsada} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" className="ponta usada" />
        </marker>
      </defs>
      {/* fundo clicável (criar estado / limpar seleção) */}
      <rect className="fundo" x={vb.x} y={vb.y} width={vb.largura} height={vb.altura} />

      {arestas.map((a) => {
        const usada = a.ids.some((id) => usadas.has(id));
        const selecionada = selecao?.tipo === "aresta" && selecao.de === a.de && selecao.para === a.para;
        const chave = a.de + ">" + a.para;
        return (
          <g
            key={chave}
            className={"aresta" + (usada ? " usada" : "") + (selecionada ? " selecionada" : "")}
            onPointerDown={eventos.arestaPointerDown && ((ev) => { ev.stopPropagation(); eventos.arestaPointerDown(a, ev); })}
            onDoubleClick={eventos.arestaDoubleClick && ((ev) => { ev.stopPropagation(); eventos.arestaDoubleClick(a, ev); })}
          >
            <path d={a.d} className="alvo" />
            <path d={a.d} className="linha" markerEnd={`url(#${usada ? setaUsada : seta})`} />
            <text x={a.texto.x} y={a.texto.y} textAnchor="middle" className="rotulo">{a.rotulo}</text>
          </g>
        );
      })}

      {ini && (
        <line
          className="entrada"
          x1={ini.x - RAIO - 32} y1={ini.y} x2={ini.x - RAIO - 2} y2={ini.y}
          markerEnd={`url(#${seta})`}
        />
      )}

      {origemLinha && (
        <line
          className="linha-temporaria"
          x1={origemLinha.x} y1={origemLinha.y} x2={linhaTemporaria.x} y2={linhaTemporaria.y}
          markerEnd={`url(#${seta})`}
        />
      )}

      {af.estados.map((e) => {
        const classes = ["estado"];
        if (ativos.has(e.id)) classes.push("ativo");
        if (selecao?.tipo === "estado" && selecao.id === e.id) classes.push("selecionado");
        return (
          <g
            key={e.id}
            className={classes.join(" ")}
            onPointerDown={eventos.estadoPointerDown && ((ev) => { ev.stopPropagation(); eventos.estadoPointerDown(e, ev); })}
            onDoubleClick={eventos.estadoDoubleClick && ((ev) => { ev.stopPropagation(); eventos.estadoDoubleClick(e, ev); })}
            onContextMenu={eventos.estadoContextMenu && ((ev) => { ev.preventDefault(); ev.stopPropagation(); eventos.estadoContextMenu(e, ev); })}
          >
            <circle cx={e.x} cy={e.y} r={RAIO} />
            {e.final && <circle cx={e.x} cy={e.y} r={RAIO - 4} className="duplo" />}
            <text x={e.x} y={e.y + 5} textAnchor="middle">{e.nome}</text>
          </g>
        );
      })}
    </svg>
  );
});

export default DiagramaAF;
