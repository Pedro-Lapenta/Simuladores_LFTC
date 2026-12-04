// Componentes compartilhados pelas páginas de simulação

import { useState } from "react";
import { EPSILON, VAZIO, mostrarCadeia, nomeConjunto, tabelaDelta } from "../nucleo/automato.js";

// Fita de entrada com o cursor (▲) sob o próximo símbolo a ler
export function Fita({ simbolos, cabeca }) {
  return (
    <table className="fita">
      <tbody>
        <tr>
          {simbolos.map((s, k) => (
            <td key={k} className={k < cabeca ? "lido" : ""}>{s}</td>
          ))}
          <td className="branco">&nbsp;</td>
        </tr>
        <tr className="cabeca">
          {[...simbolos, null].map((_, k) => (
            <td key={k}>{k === cabeca ? "▲" : ""}</td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

// |<  <  passo n de m  >  >|
export function ControlesPasso({ atual, ultimo, aoIr }) {
  const ir = (n) => aoIr(Math.max(0, Math.min(ultimo, n)));
  return (
    <div className="controles-passo">
      <button type="button" onClick={() => ir(0)} disabled={atual === 0} title="Início">|&lt;</button>
      <button type="button" onClick={() => ir(atual - 1)} disabled={atual === 0} title="Passo anterior">&lt;</button>
      <span>passo {atual} de {ultimo}</span>
      <button type="button" onClick={() => ir(atual + 1)} disabled={atual === ultimo} title="Próximo passo">&gt;</button>
      <button type="button" onClick={() => ir(ultimo)} disabled={atual === ultimo} title="Fim">&gt;|</button>
    </div>
  );
}

// Tabela de resultados de várias entradas (verde = aceita, vermelho = rejeita)
export function ResultadosMultiplos({ itens, escolhido, aoEscolher, rotuloBotao = "passo a passo" }) {
  if (itens.length === 0) return <p className="dica">Nenhuma cadeia para testar.</p>;
  const aceitas = itens.filter((i) => i.aceita).length;
  return (
    <>
      <p className="contagem">
        <span className="aceita">{aceitas} aceita(s)</span> · <span className="rejeita">{itens.length - aceitas} rejeitada(s)</span>
      </p>
      <table className="resultados">
        <thead>
          <tr><th>Entrada</th><th>Resultado</th><th></th></tr>
        </thead>
        <tbody>
          {itens.map((item, idx) => (
            <tr key={idx} className={(item.aceita ? "linha-aceita" : "linha-rejeita") + (idx === escolhido ? " escolhida" : "")}>
              <td><code>{mostrarCadeia(item.texto)}</code></td>
              <td>
                <span className={"estado-tag " + (item.aceita ? "estado-tag--aceita" : "estado-tag--rejeita")}>{item.aceita ? "Aceita" : "Rejeita"}</span>
                {!item.aceita && item.motivo && <span className="motivo">{item.motivo}</span>}
              </td>
              <td><button type="button" className="link-botao" onClick={() => aoEscolher(idx)}>{rotuloBotao}</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

// Lista das cadeias da linguagem com até N símbolos
export function CadeiasDaLinguagem({ gerar, titulo = "L" }) {
  const [max, setMax] = useState(4);
  const { aceitas, cortada } = gerar(max);
  return (
    <div>
      <label>
        Até{" "}
        <select value={max} onChange={(e) => setMax(Number(e.target.value))}>
          {Array.from({ length: 11 }, (_, n) => <option key={n} value={n}>{n}</option>)}
        </select>{" "}
        símbolos
      </label>
      {aceitas.length === 0 ? (
        <p>Nenhuma cadeia de {titulo} com até {max} símbolo(s).</p>
      ) : (
        <>
          <p className="conjunto">{"{ " + aceitas.map(mostrarCadeia).join(", ") + (cortada ? ", ... }" : " }")}</p>
          <p className="dica">{aceitas.length} cadeia(s){cortada ? " (lista interrompida, há mais)" : ""}</p>
        </>
      )}
    </div>
  );
}

// Tabela de transição δ (→ inicial, * final)
export function TabelaDelta({ af }) {
  if (af.estados.length === 0) return <p className="dica">O autômato está vazio.</p>;
  const { colunas, linhas } = tabelaDelta(af);
  return (
    <table className="delta">
      <thead>
        <tr>
          <th>δ</th>
          {colunas.map((c) => <th key={c ?? EPSILON}>{c ?? EPSILON}</th>)}
        </tr>
      </thead>
      <tbody>
        {linhas.map(({ estado, celulas }) => (
          <tr key={estado.id}>
            <th>{(estado.inicial ? "→" : "") + (estado.final ? "*" : "") + " " + estado.nome}</th>
            {celulas.map((destinos, i) => (
              <td key={i}>
                {destinos.size === 0 ? "—" : destinos.size === 1 ? nomeConjunto(af, destinos).slice(1, -1) : nomeConjunto(af, destinos)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Passo a passo de um AF sobre uma cadeia: fita, controles, estados ativos e tabela de configurações
export function PassoAPasso({ af, simbolos, resultado, passo, aoIr, juntar }) {
  if (!resultado.passos.length) return <p className="erro">Não é possível simular: {resultado.motivo}.</p>;
  const ultimo = resultado.passos.length - 1;
  const atual = resultado.passos[passo];
  const lidos = simbolos.slice(0, atual.lidos);
  const restante = simbolos.slice(atual.lidos);
  return (
    <div className="passo-a-passo">
      <ControlesPasso atual={passo} ultimo={ultimo} aoIr={aoIr} />
      <Fita simbolos={simbolos} cabeca={atual.lidos} />
      <p className="ativos-linha">
        Estados ativos: <b>{nomeConjunto(af, atual.ativos)}</b>{" "}
        {passo === ultimo && (
          <>
            <span className={"estado-tag " + (resultado.aceita ? "estado-tag--aceita" : "estado-tag--rejeita")}>{resultado.aceita ? "Aceita" : "Rejeita"}</span>
            {!resultado.aceita && <span className="motivo">{resultado.motivo}</span>}
          </>
        )}
      </p>
      <table className="passos">
        <thead>
          <tr><th>Passo</th><th>Lido</th><th>Restante</th><th>Estados ativos (fecho-ε)</th></tr>
        </thead>
        <tbody>
          {resultado.passos.map((p, idx) => (
            <tr key={idx} className={idx === passo ? "atual" : ""} onClick={() => aoIr(idx)}>
              <td>{idx}</td>
              <td>{mostrarCadeia(juntar(simbolos.slice(0, p.lidos)))}</td>
              <td>{mostrarCadeia(juntar(simbolos.slice(p.lidos)))}</td>
              <td>{p.ativos.size ? nomeConjunto(af, p.ativos) : VAZIO}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {lidos.length + restante.length === 0 && <p className="dica">Cadeia vazia (ε): basta verificar o fecho-ε do estado inicial.</p>}
    </div>
  );
}
