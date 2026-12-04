// Editor de autômato baseado em diagrama de estados (ferramentas inspiradas no JFLAP — Aula 04)

import { useEffect, useRef, useState } from "react";
import DiagramaAF, { RAIO } from "../comum/DiagramaAF.jsx";
import { EPSILON, estadoPorId, novoId } from "../nucleo/automato.js";
import * as ed from "./edicao.js";

const FERRAMENTAS = [
  { id: "selecionar", rotulo: "Selecionar / mover", tecla: "A", dica: "Clique para selecionar; arraste estados para movê-los; duplo clique no rótulo de uma transição para editá-la" },
  { id: "estado", rotulo: "Estado", tecla: "S", dica: "Clique numa área vazia para criar um estado" },
  { id: "transicao", rotulo: "Transição", tecla: "T", dica: "Arraste do estado de origem até o destino (solte no mesmo estado para um laço)" },
  { id: "remover", rotulo: "Remover", tecla: "D", dica: "Clique num estado ou transição para removê-lo" },
];

const LARGURA_MIN = 900, ALTURA_MIN = 440;

export default function EditorAF({ af, setAF, ativos, usadas }) {
  const svgRef = useRef(null);
  const quadroRef = useRef(null);
  const [ferramenta, setFerramenta] = useState("selecionar");
  const [selecao, setSelecao] = useState(null);
  const [arrasto, setArrasto] = useState(null); // { id, dx, dy }
  const [linha, setLinha] = useState(null); // { de, x, y }
  const [editor, setEditor] = useState(null); // { de, para, texto, novo, left, top }
  const [menu, setMenu] = useState(null); // { id, left, top }

  // a seleção some se o item deixar de existir
  useEffect(() => {
    if (selecao?.tipo === "estado" && !estadoPorId(af, selecao.id)) setSelecao(null);
    if (selecao?.tipo === "aresta" && !af.transicoes.some((t) => t.de === selecao.de && t.para === selecao.para)) setSelecao(null);
  }, [af, selecao]);

  // coordenadas do SVG <-> tela
  const pontoSVG = (ev) => {
    const svg = svgRef.current;
    const p = svg.createSVGPoint();
    p.x = ev.clientX;
    p.y = ev.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  };
  const naTela = (x, y) => {
    const svg = svgRef.current;
    const p = svg.createSVGPoint();
    p.x = x;
    p.y = y;
    const t = p.matrixTransform(svg.getScreenCTM());
    const caixa = quadroRef.current.getBoundingClientRect();
    return { left: t.x - caixa.left, top: t.y - caixa.top };
  };
  const estadoEm = (p) => af.estados.find((e) => Math.hypot(e.x - p.x, e.y - p.y) <= RAIO + 4);

  const fecharFlutuantes = () => {
    setMenu(null);
    setEditor(null);
  };

  const abrirEditorAresta = (de, para, novo) => {
    const a = estadoPorId(af, de), b = estadoPorId(af, para);
    const meio = de === para ? { x: a.x, y: a.y - 70 } : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    setMenu(null);
    setEditor({ de, para, novo, texto: novo ? "" : ed.simbolosDaAresta(af, de, para).join(", "), ...naTela(meio.x, meio.y) });
  };

  const confirmarEditor = () => {
    if (!editor) return;
    const simbolos = ed.lerSimbolos(editor.texto);
    setAF((atual) =>
      editor.novo ? ed.acrescentarAresta(atual, editor.de, editor.para, simbolos) : ed.definirAresta(atual, editor.de, editor.para, simbolos)
    );
    setSelecao({ tipo: "aresta", de: editor.de, para: editor.para });
    setEditor(null);
  };

  const removerSelecao = () => {
    if (selecao?.tipo === "estado") setAF((atual) => ed.removerEstado(atual, selecao.id));
    if (selecao?.tipo === "aresta") setAF((atual) => ed.removerAresta(atual, selecao.de, selecao.para));
    setSelecao(null);
  };

  // atalhos de teclado (fora de campos de texto)
  useEffect(() => {
    const aoTeclar = (ev) => {
      if (ev.target.closest?.("input, textarea, select") || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const tecla = ev.key.toUpperCase();
      const f = FERRAMENTAS.find((x) => x.tecla === tecla);
      if (f) {
        setFerramenta(f.id);
        fecharFlutuantes();
      } else if ((ev.key === "Delete" || ev.key === "Backspace") && selecao) {
        ev.preventDefault();
        removerSelecao();
      } else if (ev.key === "Escape") {
        fecharFlutuantes();
        setLinha(null);
        setSelecao(null);
      }
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  });

  const eventos = {
    fundoPointerDown(ev) {
      if (ev.button !== 0) return;
      fecharFlutuantes();
      if (ferramenta === "estado") {
        const p = pontoSVG(ev);
        const id = novoId("e");
        setAF((atual) => ed.adicionarEstado(atual, p.x, p.y, id).af);
        setSelecao({ tipo: "estado", id });
      } else {
        setSelecao(null);
      }
    },
    estadoPointerDown(e, ev) {
      // ignora um segundo dedo enquanto um arrasto está em andamento
      if (ev.button !== 0 || arrasto || linha) return;
      fecharFlutuantes();
      const p = pontoSVG(ev);
      if (ferramenta === "remover") {
        setAF((atual) => ed.removerEstado(atual, e.id));
        return;
      }
      setSelecao({ tipo: "estado", id: e.id });
      if (ferramenta === "selecionar") {
        svgRef.current.setPointerCapture(ev.pointerId);
        setArrasto({ id: e.id, dx: e.x - p.x, dy: e.y - p.y, pointerId: ev.pointerId, movido: false });
      } else if (ferramenta === "transicao") {
        svgRef.current.setPointerCapture(ev.pointerId);
        setLinha({ de: e.id, x: p.x, y: p.y, pointerId: ev.pointerId });
      }
    },
    estadoDoubleClick(e) {
      if (ferramenta === "selecionar") setSelecao({ tipo: "estado", id: e.id, renomear: Date.now() });
    },
    estadoContextMenu(e, ev) {
      setEditor(null);
      setSelecao({ tipo: "estado", id: e.id });
      const caixa = quadroRef.current.getBoundingClientRect();
      setMenu({ id: e.id, left: ev.clientX - caixa.left, top: ev.clientY - caixa.top });
    },
    arestaPointerDown(a, ev) {
      if (ev.button !== 0) return;
      fecharFlutuantes();
      if (ferramenta === "remover") {
        setAF((atual) => ed.removerAresta(atual, a.de, a.para));
        return;
      }
      setSelecao({ tipo: "aresta", de: a.de, para: a.para });
    },
    arestaDoubleClick(a) {
      if (ferramenta !== "remover") abrirEditorAresta(a.de, a.para, false);
    },
    pointerMove(ev) {
      if (!arrasto && !linha) return;
      if (arrasto && ev.pointerId !== arrasto.pointerId) return;
      const p = pontoSVG(ev);
      if (arrasto) {
        // um arrasto inteiro vira uma única entrada no desfazer
        setAF((atual) => ed.moverEstado(atual, arrasto.id, p.x + arrasto.dx, p.y + arrasto.dy), { historico: !arrasto.movido });
        if (!arrasto.movido) setArrasto({ ...arrasto, movido: true });
      }
      if (linha && ev.pointerId === linha.pointerId) setLinha({ ...linha, x: p.x, y: p.y });
    },
    pointerCancel() {
      setLinha(null);
      setArrasto(null);
    },
    pointerUp(ev) {
      if (arrasto && ev.pointerId !== arrasto.pointerId) return;
      if (linha && ev.pointerId !== linha.pointerId) return;
      if (linha) {
        const alvo = estadoEm(pontoSVG(ev));
        if (alvo) abrirEditorAresta(linha.de, alvo.id, true);
        setLinha(null);
      }
      setArrasto(null);
    },
  };

  // área de desenho cresce para caber todos os estados
  const largura = Math.max(LARGURA_MIN, ...af.estados.map((e) => e.x + 80));
  const altura = Math.max(ALTURA_MIN, ...af.estados.map((e) => e.y + 60));
  const dicaAtual = FERRAMENTAS.find((f) => f.id === ferramenta).dica;
  const estadoMenu = menu && estadoPorId(af, menu.id);

  return (
    <div className="editor-af">
      <div className="segmentado segmentado--ferramentas" role="toolbar" aria-label="Ferramentas do editor">
        {FERRAMENTAS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={ferramenta === f.id ? "ativo" : ""}
            aria-pressed={ferramenta === f.id}
            onClick={() => { setFerramenta(f.id); fecharFlutuantes(); }}
            title={f.dica + " (tecla " + f.tecla + ")"}
          >
            {f.rotulo} <kbd>{f.tecla}</kbd>
          </button>
        ))}
      </div>
      {/* linha de altura fixa: trocar de ferramenta não move o quadro */}
      <p className="dica dica-ferramenta" title={dicaAtual}>{dicaAtual}</p>

      <div className="editor-corpo">
        <div className={"quadro ferramenta-" + ferramenta} ref={quadroRef}>
          <DiagramaAF
            ref={svgRef}
            af={af}
            ativos={ativos}
            usadas={usadas}
            selecao={selecao}
            linhaTemporaria={linha}
            caixa={{ x: 0, y: 0, largura, altura }}
            eventos={eventos}
            className="editavel"
          />
          {af.estados.length === 0 && (
            <p className="vazio-dica">Escolha a ferramenta <b>Estado</b> e clique aqui para criar o primeiro estado.</p>
          )}

          {editor && (
            <form
              className="flutuante editor-rotulo"
              style={{ left: editor.left, top: editor.top }}
              onSubmit={(ev) => { ev.preventDefault(); confirmarEditor(); }}
            >
              <label>
                {estadoPorId(af, editor.de)?.nome} → {estadoPorId(af, editor.para)?.nome}:{" "}
                <input
                  autoFocus
                  value={editor.texto}
                  placeholder={EPSILON}
                  onChange={(ev) => setEditor({ ...editor, texto: ev.target.value })}
                  onKeyDown={(ev) => ev.key === "Escape" && setEditor(null)}
                  size={10}
                />
              </label>
              <button type="submit" className="btn btn--primary btn--sm">OK</button>
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => setEditor(null)}>Cancelar</button>
              <small>símbolos separados por vírgula; vazio = {EPSILON}</small>
            </form>
          )}

          {estadoMenu && (
            <div className="flutuante menu-contexto" style={{ left: menu.left, top: menu.top }} role="menu">
              <button type="button" onClick={() => { setAF((a) => ed.definirInicial(a, estadoMenu.id, !estadoMenu.inicial)); setMenu(null); }}>
                {estadoMenu.inicial ? "☑" : "☐"} Inicial
              </button>
              <button type="button" onClick={() => { setAF((a) => ed.definirFinal(a, estadoMenu.id, !estadoMenu.final)); setMenu(null); }}>
                {estadoMenu.final ? "☑" : "☐"} Final
              </button>
              <button type="button" onClick={() => { setSelecao({ tipo: "estado", id: estadoMenu.id, renomear: Date.now() }); setMenu(null); }}>
                Renomear…
              </button>
              <button type="button" className="perigo" onClick={() => { setAF((a) => ed.removerEstado(a, estadoMenu.id)); setMenu(null); }}>
                Remover estado
              </button>
            </div>
          )}
        </div>

        <Propriedades
          af={af}
          setAF={setAF}
          selecao={selecao}
          aoEditarAresta={(de, para) => abrirEditorAresta(de, para, false)}
          aoRemover={removerSelecao}
        />
      </div>
    </div>
  );
}

// Painel lateral: edita o item selecionado
function Propriedades({ af, setAF, selecao, aoEditarAresta, aoRemover }) {
  if (!selecao) {
    return (
      <aside className="propriedades">
        <h3>Propriedades</h3>
        <p className="dica">Selecione um estado ou uma transição para editá-lo.</p>
        <ul className="dica">
          <li>Botão direito num estado: inicial, final, renomear, remover.</li>
          <li>Duplo clique no rótulo de uma transição: editar símbolos.</li>
          <li><kbd>Delete</kbd> remove o item selecionado; <kbd>Esc</kbd> cancela.</li>
        </ul>
      </aside>
    );
  }
  if (selecao.tipo === "estado") {
    const e = estadoPorId(af, selecao.id);
    if (!e) return <aside className="propriedades" />;
    return <PropriedadesEstado key={e.id + (selecao.renomear ?? "")} af={af} setAF={setAF} e={e} focar={!!selecao.renomear} aoRemover={aoRemover} />;
  }
  const de = estadoPorId(af, selecao.de), para = estadoPorId(af, selecao.para);
  if (!de || !para) return <aside className="propriedades" />;
  return (
    <PropriedadesAresta
      key={selecao.de + ">" + selecao.para + ed.simbolosDaAresta(af, de.id, para.id).join(",")}
      af={af} setAF={setAF} de={de} para={para} aoEditar={aoEditarAresta} aoRemover={aoRemover}
    />
  );
}

function PropriedadesEstado({ af, setAF, e, focar, aoRemover }) {
  const [nome, setNome] = useState(e.nome);
  const [erro, setErro] = useState("");
  const salvarNome = () => {
    if (nome === e.nome) return;
    try {
      ed.renomearEstado(af, e.id, nome); // valida antes de aplicar
      setAF((a) => ed.renomearEstado(a, e.id, nome));
      setErro("");
    } catch (err) {
      setErro(err.message);
    }
  };
  const saem = af.transicoes.filter((t) => t.de === e.id);
  return (
    <aside className="propriedades">
      <h3>Estado {e.nome}</h3>
      <form onSubmit={(ev) => { ev.preventDefault(); salvarNome(); }}>
        <label>
          Nome: <input value={nome} autoFocus={focar} onChange={(ev) => setNome(ev.target.value)} onBlur={salvarNome} size={8} />
        </label>
      </form>
      {erro && <p className="erro">{erro}</p>}
      <label className="caixa">
        <input type="checkbox" checked={e.inicial} onChange={(ev) => setAF((a) => ed.definirInicial(a, e.id, ev.target.checked))} /> Estado inicial
      </label>
      <label className="caixa">
        <input type="checkbox" checked={e.final} onChange={(ev) => setAF((a) => ed.definirFinal(a, e.id, ev.target.checked))} /> Estado final
      </label>
      <p className="dica">
        {saem.length
          ? "Transições: " + saem.map((t) => "δ(" + e.nome + ", " + (t.simbolo ?? EPSILON) + ") → " + estadoPorId(af, t.para)?.nome).join("; ")
          : "Nenhuma transição sai deste estado."}
      </p>
      <button type="button" className="btn btn--secondary btn--sm perigo" onClick={aoRemover}>Remover estado</button>
    </aside>
  );
}

function PropriedadesAresta({ af, setAF, de, para, aoEditar, aoRemover }) {
  const [texto, setTexto] = useState(ed.simbolosDaAresta(af, de.id, para.id).join(", "));
  const salvar = () => setAF((a) => ed.definirAresta(a, de.id, para.id, ed.lerSimbolos(texto)));
  return (
    <aside className="propriedades">
      <h3>Transição {de.nome} → {para.nome}</h3>
      <form onSubmit={(ev) => { ev.preventDefault(); salvar(); }}>
        <label>
          Símbolos: <input value={texto} onChange={(ev) => setTexto(ev.target.value)} onBlur={salvar} size={10} placeholder={EPSILON} />
        </label>
      </form>
      <p className="dica">Separe por vírgula. Vazio ou {EPSILON} = transição em vazio.</p>
      <p>
        <button type="button" className="btn btn--secondary btn--sm" onClick={() => aoEditar(de.id, para.id)}>Editar no diagrama</button>{" "}
        <button type="button" className="btn btn--secondary btn--sm perigo" onClick={aoRemover}>Remover transição</button>
      </p>
    </aside>
  );
}
