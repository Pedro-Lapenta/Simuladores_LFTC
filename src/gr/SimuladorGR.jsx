// Simulador de Gramáticas Regulares (Aula 03)

import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { EXEMPLOS_GR } from "./exemplos.js";
import * as G from "./logica.js";
import { EPSILON, mostrarCadeia } from "../nucleo/automato.js";
import DiagramaAF from "../comum/DiagramaAF.jsx";
import { CadeiasDaLinguagem, ControlesPasso, ResultadosMultiplos } from "../comum/Simulacao.jsx";
import { CabecalhoPagina, Cartao, Secao } from "../comum/Layout.jsx";
import { CHAVE_AF, CHAVE_CADEIAS_AF, CHAVE_ORIGEM } from "../af/armazenamento.js";

const lerCadeia = (texto) => (texto === EPSILON ? [] : [...texto.replace(/\s+/g, "")]);

export default function SimuladorGR() {
  const [texto, setTexto] = useState("");
  const [cadeias, setCadeias] = useState("");
  const [inicialEscolhida, setInicialEscolhida] = useState("");
  const [escolhido, setEscolhido] = useState(0);
  const [passo, setPasso] = useState(Infinity);
  const textoRef = useRef(null);
  const navegar = useNavigate();

  let g = null, erro = "";
  try {
    g = G.lerGramatica(texto, inicialEscolhida);
  } catch (e) {
    erro = e.message;
  }
  const classe = g && G.classificar(g);

  const linhas = cadeias.split("\n").map((l) => l.trim()).filter((l) => l !== "");
  const testes = useMemo(
    () => (g ? linhas.map((l) => ({ texto: l === EPSILON ? "" : l, res: G.derivar(g, lerCadeia(l)) })) : []),
    [texto, cadeias, inicialEscolhida]
  );
  const idx = Math.min(escolhido, Math.max(0, testes.length - 1));
  const teste = testes[idx];

  let conversao = null, erroConversao = "";
  if (g && classe.regular) {
    try {
      conversao = G.grParaAF(g);
    } catch (e) {
      erroConversao = e.message;
    }
  }

  const alterarTexto = (novo) => setTexto(novo);
  const inserir = (s) => {
    const campo = textoRef.current;
    const ini = campo.selectionStart ?? texto.length, fim = campo.selectionEnd ?? texto.length;
    alterarTexto(texto.slice(0, ini) + s + texto.slice(fim));
    requestAnimationFrame(() => {
      campo.focus();
      campo.setSelectionRange(ini + s.length, ini + s.length);
    });
  };

  const abrirNoAF = () => {
    localStorage.setItem(CHAVE_AF, JSON.stringify(conversao.af));
    localStorage.setItem(CHAVE_ORIGEM, "Autômato obtido pela conversão da gramática " + G.producoesAgrupadas(g).join("; ") + ".");
    localStorage.setItem(CHAVE_CADEIAS_AF, cadeias);
    navegar("/af");
  };

  const secoes = [
    { id: "gr-gramatica", titulo: "Gramática" },
    { id: "gr-derivacao", titulo: "Derivação" },
    { id: "gr-linguagem", titulo: "Linguagem e conversão" },
  ];

  return (
    <main className="pagina">
      <CabecalhoPagina
        titulo="Gramáticas regulares"
        resumo="Defina G = (V, T, P, S), veja se ela é GLD, GLE, GLUD ou GLUE e acompanhe a derivação de cada cadeia."
        secoes={secoes}
      />

      <Secao
        id="gr-gramatica"
        numero={1}
        titulo="Gramática"
        resumo="Escreva as produções; a definição formal e a classificação se atualizam enquanto você digita."
        acoes={
          <label className="campo-inline">
            <span>Exemplo</span>
            <select
              value={EXEMPLOS_GR.findIndex((ex) => ex.texto === texto)}
              onChange={(e) => {
                const ex = EXEMPLOS_GR[Number(e.target.value)];
                if (!ex) return;
                setTexto(ex.texto);
                setCadeias(ex.cadeias.join("\n"));
                setInicialEscolhida("");
                setEscolhido(0);
                setPasso(Infinity);
              }}
            >
              <option value={-1} disabled>— personalizada —</option>
              {EXEMPLOS_GR.map((ex, i) => <option key={i} value={i}>{ex.nome}</option>)}
            </select>
          </label>
        }
      >
        <div className="grade grade--duas">
          <Cartao titulo="Produções">
            <label className="campo">
              <span>Uma variável por linha, no formato <code>S → aS | bS | A</code></span>
              <textarea
                ref={textoRef}
                rows={7}
                value={texto}
                onChange={(e) => alterarTexto(e.target.value)}
                spellCheck={false}
                className="producoes"
              />
            </label>
            <div className="linha-ferramentas">
              <div className="inserir" role="group" aria-label="Inserir símbolo">
                <span className="rotulo">Inserir</span>
                {[" → ", " | ", EPSILON].map((s) => (
                  <button key={s} type="button" className="tecla" onClick={() => inserir(s)} aria-label={"Inserir " + s.trim()}>{s.trim()}</button>
                ))}
              </div>
              {g && (
                <label className="campo-inline">
                  <span>Símbolo inicial</span>
                  <select value={g.S} onChange={(e) => setInicialEscolhida(e.target.value)}>
                    {g.V.map((v) => <option key={v}>{v}</option>)}
                  </select>
                </label>
              )}
            </div>
            <p className="dica">
              Variáveis são letras maiúsculas; os demais símbolos são terminais. Use <code>-&gt;</code> ou <code>→</code>, e{" "}
              <code>ε</code> (ou <code>&amp;</code>) para a cadeia vazia.
            </p>
            {texto.trim() !== "" && erro && <p className="erro">Erro: {erro}</p>}
          </Cartao>

          <Cartao titulo="Definição formal">
            {!g ? (
              <p className="vazio">Escreva as produções ou escolha um exemplo para ver G = (V, T, P, S) e a classificação.</p>
            ) : (
              <>
                <p className="formal">
                  G = ({"{" + g.V.join(", ") + "}"}, {"{" + g.T.join(", ") + "}"}, P, {g.S})
                </p>
                <div className="bloco-producoes">
                  <span className="rotulo">P</span>
                  <ul className="producoes-lista">
                    {G.producoesAgrupadas(g).map((p) => <li key={p}><code>{p}</code></li>)}
                  </ul>
                </div>
                {g.avisos.map((a) => <p key={a} className="aviso">{a}</p>)}

                <h4 className="rotulo-secao">Classificação</h4>
                {classe.regular ? (
                  <>
                    <p className="classificacao">
                      {classe.tipos.map((t) => (
                        <span key={t} className="selo selo--contorno" title={G.NOMES_TIPOS[t]}>{t}</span>
                      ))}
                      <span>{classe.tipos.map((t) => G.NOMES_TIPOS[t]).join(" e ")}. Gramática regular.</span>
                    </p>
                    <p className="dica">
                      {classe.unitaria
                        ? "Toda GLUD é também GLD (e toda GLUE é GLE): cada regra tem no máximo um terminal (|w| ≤ 1)."
                        : "Regras na forma " + (classe.direita ? "A → wB ou A → w" : "A → Bw ou A → w") + " com |w| ≥ 0."}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="classificacao">
                      <span className="selo selo--erro">Não regular</span>
                      <span>A gramática não é linear à direita nem à esquerda:</span>
                    </p>
                    <ul className="lista-problemas">{classe.problemas.map((p) => <li key={p}>{p}</li>)}</ul>
                    <p className="dica">A derivação ainda é simulada (busca com limite), mas não é possível convertê-la em AF.</p>
                  </>
                )}
              </>
            )}
          </Cartao>
        </div>
      </Secao>

      <Secao
        id="gr-derivacao"
        numero={2}
        titulo="Derivação"
        resumo="Teste várias cadeias e escolha uma para ver a derivação passo a passo e a árvore."
      >
        <div className="grade grade--entradas">
          <Cartao titulo="Cadeias de teste">
            <label className="campo">
              <span>Uma por linha ({EPSILON} = vazia)</span>
              <textarea rows={6} value={cadeias} onChange={(e) => setCadeias(e.target.value)} spellCheck={false} />
            </label>
            {g && (
              <ResultadosMultiplos
                itens={testes.map((t) => ({ texto: t.texto, aceita: t.res.aceita, motivo: t.res.motivo }))}
                escolhido={idx}
                aoEscolher={(i) => {
                  setEscolhido(i);
                  setPasso(0);
                }}
                rotuloBotao="Ver derivação"
              />
            )}
          </Cartao>

          <Cartao titulo={<>Derivação {teste && <code className="titulo-codigo">{mostrarCadeia(teste.texto)}</code>}</>}>
            {teste ? (
              <Derivacao res={teste.res} passo={passo} setPasso={setPasso} />
            ) : (
              <p className="vazio">Escreva uma gramática e cadeias de teste para ver a derivação de cada uma aqui.</p>
            )}
          </Cartao>
        </div>
      </Secao>

      <Secao
        id="gr-linguagem"
        numero={3}
        titulo="Linguagem e conversão"
        resumo="As cadeias que a gramática gera e o autômato finito equivalente."
      >
        <div className="grade grade--duas">
          <Cartao titulo="Cadeias de L(G)">
            {g ? <CadeiasDaLinguagem gerar={(n) => G.cadeiasGeradas(g, n)} titulo="L(G)" /> : <p className="vazio">Sem gramática ainda.</p>}
          </Cartao>

          <Cartao titulo="Conversão GR → AF">
            {!g || !classe.regular ? (
              <p className="vazio">Disponível apenas para gramáticas regulares.</p>
            ) : erroConversao ? (
              <p className="erro">{erroConversao}</p>
            ) : (
              <>
                <p className="dica">
                  {conversao.tipo === "GLD"
                    ? "GLD: cada variável vira um estado (S é o inicial) e há um novo estado final qf. A → wB vira um caminho de A até B lendo w; A → w leva a qf; A → B é uma transição ε."
                    : "GLE: um novo estado inicial qi e S como estado final. A → Bw vira um caminho de B até A lendo w; A → w é um caminho de qi até A."}
                </p>
                <div className="diagrama-rolagem diagrama-rolagem--moldura">
                  <DiagramaAF af={conversao.af} />
                </div>
                <div className="linha-botoes">
                  <button type="button" className="btn btn--primary" onClick={abrirNoAF}>Abrir no simulador de AF</button>
                  <span className="dica">Substitui o autômato que estiver aberto lá.</span>
                </div>
              </>
            )}
          </Cartao>
        </div>
      </Secao>
    </main>
  );
}

function Derivacao({ res, passo, setPasso }) {
  if (!res.aceita) {
    return (
      <p className="resultado-linha">
        <span className="estado-tag estado-tag--rejeita">Rejeita</span> <span className="motivo">{res.motivo}</span>
      </p>
    );
  }
  const ultimo = res.passos.length - 1;
  const atual = Math.min(passo, ultimo);
  const forma = (p) => (p.forma.length ? p.forma.join("") : EPSILON);
  return (
    <>
      <ControlesPasso atual={atual} ultimo={ultimo} aoIr={setPasso} />
      <p className="derivacao">
        {res.passos.slice(0, atual + 1).map((p, i) => (
          <span key={i}>
            {i > 0 && " ⇒ "}
            {i === atual ? <b>{forma(p)}</b> : forma(p)}
          </span>
        ))}
        {atual === ultimo && <> <span className="estado-tag estado-tag--aceita">Aceita</span></>}
      </p>
      <table className="passos">
        <thead>
          <tr><th>Passo</th><th>Forma sentencial</th><th>Regra aplicada</th></tr>
        </thead>
        <tbody>
          {res.passos.map((p, i) => (
            <tr key={i} className={i === atual ? "atual" : ""} onClick={() => setPasso(i)}>
              <td>{i}</td>
              <td><code>{forma(p)}</code></td>
              <td>{p.regra ? <code>{G.mostrarProducao(p.regra)}</code> : "símbolo inicial"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h4 className="rotulo-secao">Árvore de derivação</h4>
      <div className="diagrama-rolagem diagrama-rolagem--moldura">
        <ArvoreDerivacao raiz={G.arvoreDeDerivacao(res.passos.slice(0, atual + 1))} />
      </div>
    </>
  );
}

// Desenho da árvore: folhas espaçadas igualmente, pais centralizados sobre os filhos
function ArvoreDerivacao({ raiz }) {
  if (!raiz) return null;
  const DX = 38, DY = 52, M = 24;
  const nos = [], arestas = [];
  let proximaFolha = 0, profundidade = 0;
  const posicionar = (no, nivel) => {
    profundidade = Math.max(profundidade, nivel);
    let x;
    if (no.filhos.length === 0) x = proximaFolha++ * DX;
    else {
      const xs = no.filhos.map((f) => posicionar(f, nivel + 1));
      x = (xs[0] + xs[xs.length - 1]) / 2;
      no.filhos.forEach((f, i) => arestas.push({ x1: x, y1: nivel * DY, x2: xs[i], y2: (nivel + 1) * DY }));
    }
    nos.push({ x, y: nivel * DY, rotulo: no.rotulo });
    return x;
  };
  posicionar(raiz, 0);
  const largura = Math.max(1, proximaFolha - 1) * DX + 2 * M;
  const altura = profundidade * DY + 2 * M;
  return (
    <svg className="arvore" width={largura} height={altura} viewBox={`${-M} ${-M} ${largura} ${altura}`}>
      {arestas.map((a, i) => <line key={i} {...a} />)}
      {nos.map((n, i) => (
        <g key={i} className={/^[A-Z]$/.test(n.rotulo) ? "variavel" : "terminal"}>
          <circle cx={n.x} cy={n.y} r={14} />
          <text x={n.x} y={n.y + 5} textAnchor="middle">{n.rotulo}</text>
        </g>
      ))}
    </svg>
  );
}
