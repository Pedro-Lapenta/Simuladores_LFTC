// Simulador de Autômatos Finitos (AFD e AFND) baseado em diagrama de estados

import { useEffect, useMemo, useRef, useState } from "react";
import EditorAF from "./EditorAF.jsx";
import useHistorico from "../comum/useHistorico.js";
import { EXEMPLOS_AF } from "./exemplos.js";
import {
  EPSILON, afVazio, alfabeto, cadeiasAceitas, classificar, errosDoAF, juntarSimbolos,
  layoutAutomatico, mostrarCadeia, simular, tokenizar, validarAF,
} from "../nucleo/automato.js";
import { CadeiasDaLinguagem, PassoAPasso, ResultadosMultiplos, TabelaDelta } from "../comum/Simulacao.jsx";
import DiagramaAF from "../comum/DiagramaAF.jsx";
import { Abas, CabecalhoPagina, Cartao, Secao } from "../comum/Layout.jsx";

import { CHAVE_AF, CHAVE_CADEIAS_AF as CHAVE_CADEIAS, CHAVE_ORIGEM } from "./armazenamento.js";

// Mesmo autômato, ignorando posições no diagrama
const assinatura = (af) =>
  JSON.stringify([
    af.estados.map((e) => [e.id, e.nome, e.inicial, e.final]),
    af.transicoes.map((t) => [t.de, t.para, t.simbolo]),
  ]);
const mesmoAutomato = (a, b) => a === b || assinatura(a) === assinatura(b);

// A página sempre começa vazia, exceto quando chega pela conversão GR -> AF
function carregarInicial() {
  try {
    if (localStorage.getItem(CHAVE_ORIGEM) !== null) {
      return { af: validarAF(JSON.parse(localStorage.getItem(CHAVE_AF))), cadeias: localStorage.getItem(CHAVE_CADEIAS) ?? "" };
    }
  } catch {
    /* conversão inválida: começa vazio */
  }
  return { af: afVazio(), cadeias: "" };
}

export default function SimuladorAF() {
  const inicial = useMemo(carregarInicial, []);
  const historico = useHistorico(inicial.af);
  const af = historico.valor;
  const setAF = historico.alterar;
  // exemplo carregado (some do seletor quando o autômato é editado)
  const [exemplo, setExemplo] = useState(null); // { indice, af }
  const [multiplas, setMultiplas] = useState(inicial.cadeias);
  const [entrada, setEntrada] = useState("");
  const [simulada, setSimulada] = useState(null); // cadeia em simulação passo a passo
  const [passo, setPasso] = useState(0);
  const [aviso, setAviso] = useState(() => localStorage.getItem(CHAVE_ORIGEM) ?? "");
  const [erroArquivo, setErroArquivo] = useState("");
  const arquivoRef = useRef(null);
  const passoRef = useRef(null);

  useEffect(() => {
    for (const chave of [CHAVE_ORIGEM, CHAVE_AF, CHAVE_CADEIAS]) localStorage.removeItem(chave);
  }, []);
  useEffect(() => {
    if (exemplo && !mesmoAutomato(exemplo.af, af)) setExemplo(null);
  }, [af, exemplo]);

  // Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y (fora de campos de texto, que têm o próprio desfazer)
  const { desfazer, refazer } = historico;
  useEffect(() => {
    const aoTeclar = (ev) => {
      if (!(ev.ctrlKey || ev.metaKey) || ev.target.closest?.("input, textarea, select")) return;
      const tecla = ev.key.toLowerCase();
      if (tecla === "z" && !ev.shiftKey) desfazer();
      else if ((tecla === "z" && ev.shiftKey) || tecla === "y") refazer();
      else return;
      ev.preventDefault();
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [desfazer, refazer]);

  const sigma = alfabeto(af);
  const classe = classificar(af);
  const erros = errosDoAF(af);
  const juntar = (simbolos) => juntarSimbolos(simbolos, sigma);

  // simulação passo a passo (recalculada se o autômato for editado)
  const simbolosSim = simulada === null ? [] : tokenizar(simulada, sigma);
  const resultado = simulada === null ? null : simular(af, simbolosSim);
  const ultimo = resultado ? Math.max(0, resultado.passos.length - 1) : 0;
  const passoAtual = Math.min(passo, ultimo);
  const configuracao = resultado?.passos[passoAtual];

  // múltiplas entradas
  const linhas = multiplas.split("\n").map((l) => l.trim()).filter((l) => l !== "");
  const itens = linhas.map((texto) => {
    const r = simular(af, tokenizar(texto, sigma));
    return { texto: texto === EPSILON ? "" : texto, aceita: r.aceita, motivo: r.motivo };
  });

  const iniciarSimulacao = (texto, irAoFim) => {
    setEntrada(texto);
    setSimulada(texto);
    setPasso(irAoFim ? Infinity : 0);
    setTimeout(() => passoRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 0);
  };

  const carregarAF = (novo, cadeias, mensagem = "", indiceExemplo = null) => {
    setAF(novo);
    setExemplo(indiceExemplo === null ? null : { indice: indiceExemplo, af: novo });
    if (cadeias !== undefined) setMultiplas(cadeias);
    setSimulada(null);
    setAviso(mensagem);
    setErroArquivo("");
  };

  const exportar = () => {
    const dados = JSON.stringify({ formato: "lftc-af", versao: 1, ...af }, null, 2);
    const url = URL.createObjectURL(new Blob([dados], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "automato.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const importar = async (ev) => {
    const arquivo = ev.target.files[0];
    ev.target.value = "";
    if (!arquivo) return;
    try {
      carregarAF(validarAF(JSON.parse(await arquivo.text())), undefined, "Autômato importado de " + arquivo.name + ".");
    } catch (e) {
      setErroArquivo("Não foi possível importar: " + e.message);
    }
  };

  const nomes = (lista) => "{" + lista.map((e) => e.nome).join(", ") + "}";
  const q0 = af.estados.find((e) => e.inicial);

  const secoes = [
    { id: "af-diagrama", titulo: "Diagrama" },
    { id: "af-simulacao", titulo: "Simulação" },
    { id: "af-analise", titulo: "Análise" },
  ];
  const cadeiaSimulada = simulada !== null ? mostrarCadeia(juntar(simbolosSim)) : null;

  return (
    <main className="pagina">
      <CabecalhoPagina
        titulo="Autômatos finitos"
        resumo="Desenhe o diagrama de estados, simule cadeias passo a passo e veja a tabela δ. Aceita AFD e AFND, inclusive com transições ε."
        secoes={secoes}
      />

      <Secao
        id="af-diagrama"
        numero={1}
        titulo="Diagrama de estados"
        resumo="Crie estados e transições direto no quadro. A classificação AFD/AFND acompanha cada edição."
        acoes={
          <>
            <label className="campo-inline">
              <span>Exemplo</span>
              <select
                value={exemplo ? exemplo.indice : ""}
                onChange={(e) => {
                  const i = Number(e.target.value);
                  const ex = EXEMPLOS_AF[i];
                  if (ex && e.target.value !== "") carregarAF(ex.af(), ex.cadeias.join("\n"), "", i);
                }}
              >
                <option value="" disabled>— personalizado —</option>
                {EXEMPLOS_AF.map((ex, i) => <option key={i} value={i}>{ex.nome}</option>)}
              </select>
            </label>
          </>
        }
      >
        {aviso && <p className="aviso">{aviso} <button type="button" className="link" onClick={() => setAviso("")}>Fechar aviso</button></p>}
        {erroArquivo && <p className="erro">{erroArquivo}</p>}

        <Cartao className="cartao--editor">
          <div className="barra-arquivo" role="group" aria-label="Arquivo e histórico">
            <button type="button" className="btn btn--secondary btn--sm" onClick={desfazer} disabled={!historico.podeDesfazer} title="Desfazer (Ctrl+Z)">Desfazer</button>
            <button type="button" className="btn btn--secondary btn--sm" onClick={refazer} disabled={!historico.podeRefazer} title="Refazer (Ctrl+Shift+Z)">Refazer</button>
            <span className="separador" aria-hidden="true" />
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => carregarAF(afVazio(), "")}>Novo autômato</button>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => setAF(layoutAutomatico(af))} disabled={!af.estados.length}>Organizar diagrama</button>
            <button type="button" className="btn btn--secondary btn--sm" onClick={exportar}>Exportar JSON</button>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => arquivoRef.current.click()}>Importar JSON</button>
            <input ref={arquivoRef} type="file" accept=".json,application/json" hidden onChange={importar} />
          </div>

          <EditorAF af={af} setAF={setAF} ativos={configuracao?.ativos ?? new Set()} usadas={configuracao?.usadas ?? new Set()} />

          {/* abaixo do quadro: o texto muda a cada edição e não pode empurrar o diagrama */}
          <div className="resumo-af">
            <div className="classificacao">
              <span className={"selo " + (classe.tipo === "AFD" ? "selo--contorno" : "selo--cheio")}>{classe.tipo}</span>
              <p>
                {classe.tipo === "AFD"
                  ? "Determinístico: no máximo uma transição por (estado, símbolo) e nenhuma transição ε."
                  : "Não determinístico: " + classe.motivos.join("; ") + "."}
                {classe.tipo === "AFD" && af.estados.length > 0 && !classe.total && (
                  <span className="muted"> Função δ parcial (faltam {classe.faltando.slice(0, 4).join(", ")}{classe.faltando.length > 4 ? ", …" : ""}): a cadeia é rejeitada se não houver transição.</span>
                )}
              </p>
            </div>
            <dl className="quintupla">
              <div><dt>M</dt><dd>(Q, Σ, δ, q0, F)</dd></div>
              <div><dt>Q</dt><dd>{nomes(af.estados)}</dd></div>
              <div><dt>Σ</dt><dd>{"{" + sigma.join(", ") + "}"}</dd></div>
              <div><dt>q0</dt><dd>{q0 ? q0.nome : "?"}</dd></div>
              <div><dt>F</dt><dd>{nomes(af.estados.filter((e) => e.final))}</dd></div>
            </dl>
            {/* com o quadro vazio a dica dentro dele já orienta; o aviso só aparece depois do primeiro estado */}
            {af.estados.length > 0 && erros.length > 0 && <p className="erro">Atenção: {erros.join("; ")}.</p>}
          </div>
        </Cartao>
      </Secao>

      <Secao
        id="af-simulacao"
        numero={2}
        titulo="Simulação"
        resumo="Teste uma cadeia ou várias de uma vez e acompanhe a leitura símbolo a símbolo."
      >
        <div className="grade grade--entradas">
          <Cartao titulo="Entradas">
            <Abas
              rotulo="Tipo de entrada"
              abas={[
                {
                  titulo: "Entrada única",
                  conteudo: (
                    <>
                      <form className="form-cadeia" onSubmit={(e) => { e.preventDefault(); iniciarSimulacao(entrada, false); }}>
                        <label className="campo">
                          <span>Cadeia</span>
                          <input
                            value={entrada}
                            onChange={(e) => setEntrada(e.target.value)}
                            placeholder={"vazio = " + EPSILON}
                            spellCheck={false}
                          />
                        </label>
                        <div className="linha-botoes">
                          <button type="submit" className="btn btn--primary">Simular passo a passo</button>
                          <button type="button" className="btn btn--secondary" onClick={() => iniciarSimulacao(entrada, true)}>Executar</button>
                        </div>
                      </form>
                      {sigma.some((s) => s.length > 1) && (
                        <p className="dica">Σ tem símbolos com mais de um caractere: separe-os por espaço (ex.: <code>ligar desligar</code>).</p>
                      )}
                      {resultado && simulada !== null && (
                        <p className="resultado-linha">
                          Resultado para <code>{cadeiaSimulada}</code>{" "}
                          <span className={"estado-tag " + (resultado.aceita ? "estado-tag--aceita" : "estado-tag--rejeita")}>{resultado.aceita ? "Aceita" : "Rejeita"}</span>
                        </p>
                      )}
                    </>
                  ),
                },
                {
                  titulo: "Múltiplas entradas" + (itens.length ? " (" + itens.length + ")" : ""),
                  conteudo: (
                    <>
                      <label className="campo">
                        <span>Cadeias, uma por linha ({EPSILON} = vazia)</span>
                        <textarea rows={6} value={multiplas} onChange={(e) => setMultiplas(e.target.value)} spellCheck={false} />
                      </label>
                      <ResultadosMultiplos
                        itens={itens}
                        escolhido={itens.findIndex((i) => simulada !== null && (i.texto === simulada || (i.texto === "" && simulada === EPSILON)))}
                        aoEscolher={(idx) => iniciarSimulacao(linhas[idx], false)}
                      />
                    </>
                  ),
                },
              ]}
            />
          </Cartao>

          <div ref={passoRef}>
            <Cartao titulo={<>Passo a passo {cadeiaSimulada !== null && <code className="titulo-codigo">{cadeiaSimulada}</code>}</>}>
              {resultado ? (
                <>
                  {resultado.passos.length > 0 && (
                    <div className="diagrama-rolagem diagrama-rolagem--moldura">
                      <DiagramaAF af={af} ativos={configuracao?.ativos} usadas={configuracao?.usadas} />
                    </div>
                  )}
                  <PassoAPasso af={af} simbolos={simbolosSim} resultado={resultado} passo={passoAtual} aoIr={setPasso} juntar={juntar} />
                </>
              ) : (
                <p className="vazio">Simule uma cadeia em "Entradas" para ver a fita, os estados ativos e cada configuração aqui.</p>
              )}
            </Cartao>
          </div>
        </div>
      </Secao>

      <Secao id="af-analise" numero={3} titulo="Análise" resumo="A função de transição em tabela e as cadeias que o autômato aceita.">
        <div className="grade grade--duas">
          <Cartao titulo="Tabela de transição δ">
            <p className="dica">→ inicial, * final</p>
            <TabelaDelta af={af} />
          </Cartao>
          <Cartao titulo="Cadeias de L(M)">
            <CadeiasDaLinguagem gerar={(n) => cadeiasAceitas(af, n)} titulo="L(M)" />
          </Cartao>
        </div>
      </Secao>
    </main>
  );
}
