// Simulador de ER em notação formal: ER -> AFND-ε (Thompson) -> simulação passo a passo

import { useMemo, useRef, useState } from "react";
import { EXEMPLOS, agrupamento, analisar, erParaAF, simbolosDaArvore } from "./logica.js";
import { EPSILON, VAZIO, cadeiasAceitas, mostrarCadeia, simular } from "../nucleo/automato.js";
import DiagramaAF from "../comum/DiagramaAF.jsx";
import { CabecalhoPagina, Cartao, Secao } from "../comum/Layout.jsx";
import AlternarER from "./AlternarER.jsx";
import { CadeiasDaLinguagem, PassoAPasso, ResultadosMultiplos, TabelaDelta } from "../comum/Simulacao.jsx";

export default function SimuladorER() {
  const [er, setER] = useState("");
  const [alfabetoTexto, setAlfabetoTexto] = useState("");
  const [cadeias, setCadeias] = useState("");
  const [escolhido, setEscolhido] = useState(0);
  const [passo, setPasso] = useState(Infinity);
  const campoRef = useRef(null);

  const compilado = useMemo(() => {
    try {
      const arvore = analisar(er);
      const daER = [...simbolosDaArvore(arvore, new Set())].sort();
      const informado = [...new Set(alfabetoTexto.replace(/[\s,{}]/g, ""))].sort();
      let sigma = daER;
      if (informado.length) {
        const faltando = daER.filter((c) => !informado.includes(c));
        if (faltando.length) throw new Error("os símbolos " + faltando.join(", ") + " aparecem na ER mas não estão em Σ");
        sigma = informado;
      }
      return { arvore, sigma, af: erParaAF(arvore) };
    } catch (e) {
      return { erro: e.message };
    }
  }, [er, alfabetoTexto]);

  const { af, sigma, arvore } = compilado;
  const linhas = cadeias.split("\n").map((l) => l.trim()).filter((l) => l !== "");
  const testes = af
    ? linhas.map((l) => {
        const simbolos = l === EPSILON ? [] : [...l];
        return { texto: simbolos.join(""), simbolos, res: simular(af, simbolos, sigma) };
      })
    : [];
  const idx = Math.min(escolhido, Math.max(0, testes.length - 1));
  const teste = testes[idx];
  const ultimo = teste ? teste.res.passos.length - 1 : 0;
  const passoAtual = Math.min(passo, ultimo);
  const config = teste?.res.passos[passoAtual];

  const carregarExemplo = (i) => {
    const ex = EXEMPLOS[i];
    setER(ex.er);
    setAlfabetoTexto("");
    setCadeias(ex.cadeias.join("\n"));
    setEscolhido(0);
    setPasso(Infinity);
  };

  const inserir = (s) => {
    const campo = campoRef.current;
    const ini = campo.selectionStart ?? er.length, fim = campo.selectionEnd ?? er.length;
    setER(er.slice(0, ini) + s + er.slice(fim));
    requestAnimationFrame(() => {
      campo.focus();
      campo.setSelectionRange(ini + s.length, ini + s.length);
    });
  };

  const secoes = [
    { id: "er-expressao", titulo: "Expressão" },
    { id: "er-reconhecimento", titulo: "Reconhecimento" },
    { id: "er-analise", titulo: "Análise" },
  ];
  const semAF = <p className="vazio">Escreva uma expressão válida para ver o AFND-ε e a simulação aqui.</p>;

  return (
    <main className="pagina">
      <CabecalhoPagina
        titulo="Expressões regulares"
        resumo="A expressão é convertida num AFND-ε pela construção de Thompson, que é simulado sobre as cadeias de teste."
        secoes={secoes}
      >
        <AlternarER />
      </CabecalhoPagina>

      <Secao
        id="er-expressao"
        numero={1}
        titulo="Expressão e cadeias"
        resumo="Escreva a ER em notação formal e as cadeias que quer testar."
        acoes={
          <label className="campo-inline">
            <span>Exemplo</span>
            <select value={EXEMPLOS.findIndex((ex) => ex.er === er)} onChange={(e) => carregarExemplo(Number(e.target.value))}>
              <option value={-1} disabled>— personalizada —</option>
              {EXEMPLOS.map((ex, i) => <option key={i} value={i}>{ex.nome + "  —  " + ex.er}</option>)}
            </select>
          </label>
        }
      >
        <div className="grade grade--duas">
          <Cartao titulo="Expressão regular">
            <label className="campo">
              <span>ER</span>
              <input ref={campoRef} className="campo-er" value={er} onChange={(e) => setER(e.target.value)} spellCheck={false} autoComplete="off" />
            </label>
            <div className="inserir" role="group" aria-label="Inserir símbolo">
              <span className="rotulo">Inserir</span>
              {[EPSILON, VAZIO, "|", "*", "(", ")"].map((s) => (
                <button key={s} type="button" className="tecla" onClick={() => inserir(s)} aria-label={"Inserir " + s}>{s}</button>
              ))}
            </div>
            <label className="campo">
              <span>Alfabeto Σ (opcional)</span>
              <input value={alfabetoTexto} onChange={(e) => setAlfabetoTexto(e.target.value)} placeholder="automático (ex: a,b)" />
            </label>
            {er.trim() === "" ? null : compilado.erro ? (
              <p className="erro">Erro: {compilado.erro}</p>
            ) : (
              <dl className="quintupla">
                <div><dt>Σ</dt><dd>{"{" + sigma.join(", ") + "}"}</dd></div>
                <div><dt>Agrupamento implícito</dt><dd>{agrupamento(arvore, true)}</dd></div>
                <div><dt>AFND-ε</dt><dd>{af.estados.length} estados, {af.transicoes.length} transições</dd></div>
              </dl>
            )}
            <details className="sintaxe">
              <summary>Sintaxe</summary>
              <ul>
                <li>União: <code>|</code> ou <code>+</code></li>
                <li>Concatenação: justaposição ou <code>.</code></li>
                <li>Fechamento de Kleene: <code>*</code></li>
                <li>Cadeia vazia: <code>ε</code> &nbsp; Linguagem vazia: <code>∅</code></li>
                <li>Precedência: <code>*</code> &gt; concatenação &gt; <code>|</code></li>
              </ul>
            </details>
          </Cartao>

          <Cartao titulo="Cadeias de teste">
            <label className="campo">
              <span>Uma por linha ({EPSILON} = vazia)</span>
              <textarea rows={6} value={cadeias} onChange={(e) => setCadeias(e.target.value)} spellCheck={false} />
            </label>
            {af && (
              <ResultadosMultiplos
                itens={testes.map((t) => ({ texto: t.texto, aceita: t.res.aceita, motivo: t.res.motivo }))}
                escolhido={idx}
                aoEscolher={(i) => { setEscolhido(i); setPasso(0); }}
                rotuloBotao="Passo a passo"
              />
            )}
          </Cartao>
        </div>
      </Secao>

      <Secao
        id="er-reconhecimento"
        numero={2}
        titulo="Reconhecimento"
        resumo="O AFND-ε da construção de Thompson lendo a cadeia escolhida. Estados ativos em destaque; o círculo duplo é o estado final."
      >
        <Cartao titulo={<>AFND-ε {teste && <code className="titulo-codigo">{mostrarCadeia(teste.texto)}</code>}</>}>
          {!af ? semAF : (
            <>
              <div className="diagrama-rolagem diagrama-rolagem--moldura">
                <DiagramaAF af={af} ativos={config?.ativos} usadas={config?.usadas} />
              </div>
              {teste ? (
                <PassoAPasso af={af} simbolos={teste.simbolos} resultado={teste.res} passo={passoAtual} aoIr={setPasso} juntar={(s) => s.join("")} />
              ) : (
                <p className="vazio">Escreva cadeias de teste para simular a leitura.</p>
              )}
            </>
          )}
        </Cartao>
      </Secao>

      <Secao id="er-analise" numero={3} titulo="Análise" resumo="As cadeias da linguagem e a função de transição do AFND-ε.">
        <div className="grade grade--duas">
          <Cartao titulo="Cadeias de L(ER)">
            {af ? <CadeiasDaLinguagem gerar={(n) => cadeiasAceitas(af, n)} titulo="L(ER)" /> : semAF}
          </Cartao>
          <Cartao titulo="Tabela de transição δ">
            {af ? (
              <>
                <p className="dica">→ inicial, * final</p>
                <TabelaDelta af={af} />
              </>
            ) : semAF}
          </Cartao>
        </div>
      </Secao>
    </main>
  );
}
