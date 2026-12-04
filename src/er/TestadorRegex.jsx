// Testador de REGEX (expressões regulares do JavaScript), linha a linha

import { useState } from "react";
import { CabecalhoPagina, Cartao, Secao } from "../comum/Layout.jsx";
import AlternarER from "./AlternarER.jsx";

const EXEMPLOS = [
  { nome: "Número inteiro", padrao: "^-?\\d+$", texto: "42\n-7\n3.14\nabc\n0" },
  { nome: "Data dd/mm/aaaa", padrao: "^(\\d{2})/(\\d{2})/(\\d{4})$", texto: "09/10/2026\n1/1/2026\n31/12/1999\n2026-10-09" },
  { nome: "CEP", padrao: "^\\d{5}-?\\d{3}$", texto: "19060-900\n19060900\n1906-900\n19060-90a" },
  { nome: "E-mail simples", padrao: "^[\\w.]+@(\\w+)\\.\\w+(\\.\\w+)?$", texto: "aluno@unesp.br\nfulano.silva@gmail.com\nsem-arroba.com\n@vazio.com" },
  { nome: "Palavras com maiúscula", padrao: "\\b[A-Z]\\w*", texto: "Alan Turing e Noam Chomsky\nexpressoes regulares\nUNESP Presidente Prudente" },
  { nome: "Placa de carro", padrao: "^([A-Z]{3})-?(\\d[A-Z0-9]\\d{2})$", texto: "ABC-1234\nBRA2E19\nAB-1234\nabc1234" },
  { nome: "Só a's e b's (ignorar maiúsculas)", padrao: "^(a|b)*$", texto: "abba\nABab\nabc\n", flagI: true },
];

function procurar(re, linha) {
  if (re.global) return [...linha.matchAll(re)];
  const achado = linha.match(re);
  return achado ? [achado] : [];
}

// Linha com cada correspondência dentro de <mark>
function Destacado({ linha, achados }) {
  const partes = [];
  let ultimo = 0;
  achados.forEach((m, i) => {
    if (m[0] === "") return;
    partes.push(linha.slice(ultimo, m.index));
    partes.push(<mark key={i}>{m[0]}</mark>);
    ultimo = m.index + m[0].length;
  });
  partes.push(linha.slice(ultimo));
  return <code>{partes}</code>;
}

function descreverGrupos(m) {
  if (m.length === 1) return "—";
  return m.slice(1)
    .map((g, i) => "$" + (i + 1) + " = " + (g === undefined ? "(não participou)" : '"' + g + '"'))
    .join(", ");
}

export default function TestadorRegex() {
  const [padrao, setPadrao] = useState("");
  const [texto, setTexto] = useState("");
  const [flagG, setFlagG] = useState(true);
  const [flagI, setFlagI] = useState(false);

  let re = null, erro = "";
  if (padrao !== "") {
    try {
      re = new RegExp(padrao, (flagG ? "g" : "") + (flagI ? "i" : ""));
    } catch (e) {
      erro = "Expressão inválida: " + e.message;
    }
  }

  const linhas = re
    ? texto.split("\n").map((linha, idx) => ({ linha, numero: idx + 1, achados: linha === "" ? [] : procurar(re, linha) })).filter((l) => l.linha !== "")
    : [];
  const casaram = linhas.filter((l) => l.achados.length).length;
  const correspondencias = linhas.flatMap((l) => l.achados.map((m) => ({ m, numero: l.numero })));

  const carregarExemplo = (i) => {
    const ex = EXEMPLOS[i];
    setPadrao(ex.padrao);
    setTexto(ex.texto);
    setFlagG(true);
    setFlagI(Boolean(ex.flagI));
  };

  const secoes = [
    { id: "rx-expressao", titulo: "Expressão e texto" },
    { id: "rx-resultado", titulo: "Resultado" },
    { id: "rx-referencia", titulo: "Referência" },
  ];

  return (
    <main className="pagina">
      <CabecalhoPagina
        titulo="Expressões regulares"
        resumo="Expressões regulares estendidas, como usadas em linguagens de programação, testadas linha a linha."
        secoes={secoes}
      >
        <AlternarER />
      </CabecalhoPagina>

      <Secao
        id="rx-expressao"
        numero={1}
        titulo="Expressão e texto"
        resumo="Cada linha do texto é testada separadamente. Use ^ no início e $ no fim para exigir que a linha inteira case."
        acoes={
          <label className="campo-inline">
            <span>Exemplo</span>
            <select value={EXEMPLOS.findIndex((ex) => ex.padrao === padrao)} onChange={(e) => carregarExemplo(Number(e.target.value))}>
              <option value={-1} disabled>— personalizada —</option>
              {EXEMPLOS.map((ex, i) => <option key={i} value={i}>{ex.nome}</option>)}
            </select>
          </label>
        }
      >
        <div className="grade grade--duas">
          <Cartao titulo="Expressão">
            <label className="campo">
              <span>Padrão</span>
              <span className="campo-barras">
                <span aria-hidden="true">/</span>
                <input className="campo-er" value={padrao} onChange={(e) => setPadrao(e.target.value)} spellCheck={false} autoComplete="off" />
                <span aria-hidden="true">/</span>
              </span>
            </label>
            <div className="opcoes">
              <label className="caixa"><input type="checkbox" checked={flagG} onChange={(e) => setFlagG(e.target.checked)} /> <code>g</code> todas as ocorrências</label>
              <label className="caixa"><input type="checkbox" checked={flagI} onChange={(e) => setFlagI(e.target.checked)} /> <code>i</code> ignorar maiúsculas</label>
            </div>
            {erro && <p className="erro">{erro}</p>}
          </Cartao>
          <Cartao titulo="Texto de teste">
            <label className="campo">
              <span>Uma linha por caso</span>
              <textarea rows={8} value={texto} onChange={(e) => setTexto(e.target.value)} spellCheck={false} />
            </label>
          </Cartao>
        </div>
      </Secao>

      <Secao id="rx-resultado" numero={2} titulo="Resultado" resumo="Quais linhas casaram e cada correspondência com seus grupos.">
        <div className="grade grade--entradas">
          <Cartao titulo="Linhas">
            {padrao === "" ? (
              <p className="vazio">Digite uma expressão para testar o texto.</p>
            ) : re && (
              <>
                <p className="contagem">{casaram} de {linhas.length} linha(s) casaram</p>
                <ol className="linhas-regex">
                  {linhas.map((l) => (
                    <li key={l.numero} value={l.numero}>
                      <Destacado linha={l.linha} achados={l.achados} />
                      <span className={"estado-tag " + (l.achados.length ? "estado-tag--aceita" : "estado-tag--rejeita")}>
                        {l.achados.length ? "Casou (" + l.achados.length + ")" : "Não casou"}
                      </span>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </Cartao>
          <Cartao titulo="Correspondências">
            {!re ? (
              <p className="vazio">Nenhuma correspondência ainda.</p>
            ) : (
              <>
                <p className="contagem">{correspondencias.length} correspondência(s)</p>
                <div className="tabela-rolagem">
                  <table className="passos">
                    <thead>
                      <tr><th>#</th><th>Linha</th><th>Posição</th><th>Trecho</th><th>Grupos</th></tr>
                    </thead>
                    <tbody>
                      {correspondencias.map(({ m, numero }, i) => (
                        <tr key={i}>
                          <td>{i + 1}</td>
                          <td>{numero}</td>
                          <td>{m.index + "–" + (m.index + m[0].length)}</td>
                          <td><code>{m[0] === "" ? "(vazio)" : m[0]}</code></td>
                          <td>{descreverGrupos(m)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </Cartao>
        </div>
      </Secao>

      <Secao id="rx-referencia" numero={3} titulo="Referência rápida">
        <Cartao>
          <dl className="referencia">
            <dt><code>^ $</code></dt><dd>início e fim da linha</dd>
            <dt><code>.</code></dt><dd>qualquer caractere</dd>
            <dt><code>a|b</code></dt><dd>a ou b</dd>
            <dt><code>[abc]</code></dt><dd>um dos caracteres</dd>
            <dt><code>[a-z]</code></dt><dd>intervalo de caracteres</dd>
            <dt><code>[^abc]</code></dt><dd>qualquer um, exceto esses</dd>
            <dt><code>\d \w \s</code></dt><dd>dígito, letra/dígito/_, espaço</dd>
            <dt><code>a* a+ a?</code></dt><dd>zero ou mais, um ou mais, zero ou um</dd>
            <dt><code>a{"{2,4}"}</code></dt><dd>de 2 a 4 vezes</dd>
            <dt><code>(...)</code></dt><dd>grupo de captura</dd>
          </dl>
        </Cartao>
      </Secao>
    </main>
  );
}
