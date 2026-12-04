// Estrutura visual comum das páginas dos simuladores:
// cabeçalho com índice das etapas, seções numeradas, cartões e abas.

import { useId, useState } from "react";

// Rola até a seção sem mexer no hash (o hash é usado pelas rotas)
const irPara = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

export function CabecalhoPagina({ titulo, resumo, secoes = [], children }) {
  return (
    <header className="pagina-cabecalho">
      <div className="pagina-cabecalho__texto">
        <h1>{titulo}</h1>
        <p className="pagina-cabecalho__resumo">{resumo}</p>
        {children}
      </div>
      {secoes.length > 0 && (
        <nav className="indice" aria-label="Etapas desta página">
          {secoes.map((s, i) => (
            <button key={s.id} type="button" className="indice__item" onClick={() => irPara(s.id)}>
              <span className="indice__numero">{String(i + 1).padStart(2, "0")}</span>
              {s.titulo}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}

export function Secao({ id, numero, titulo, resumo, acoes, children }) {
  return (
    <section className="secao" id={id} aria-labelledby={id + "-titulo"}>
      <div className="secao__cabeca">
        <div>
          <p className="secao__numero">{String(numero).padStart(2, "0")}</p>
          <h2 id={id + "-titulo"}>{titulo}</h2>
          {resumo && <p className="secao__resumo">{resumo}</p>}
        </div>
        {acoes && <div className="secao__acoes">{acoes}</div>}
      </div>
      {children}
    </section>
  );
}

export function Cartao({ titulo, acoes, className = "", children }) {
  return (
    <div className={"cartao " + className}>
      {(titulo || acoes) && (
        <div className="cartao__cabeca">
          {titulo && <h3>{titulo}</h3>}
          {acoes && <div className="cartao__acoes">{acoes}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

// Abas simples (só troca o que está à vista; o conteúdo de cada aba é o mesmo de antes)
export function Abas({ abas, rotulo }) {
  const [ativa, setAtiva] = useState(0);
  const base = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <div className="abas">
      <div className="segmentado" role="tablist" aria-label={rotulo}>
        {abas.map((a, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            id={base + "-aba-" + i}
            aria-selected={i === ativa}
            aria-controls={base + "-painel-" + i}
            className={i === ativa ? "ativo" : ""}
            onClick={() => setAtiva(i)}
          >
            {a.titulo}
          </button>
        ))}
      </div>
      {abas.map((a, i) => (
        <div key={i} role="tabpanel" id={base + "-painel-" + i} aria-labelledby={base + "-aba-" + i} hidden={i !== ativa}>
          {a.conteudo}
        </div>
      ))}
    </div>
  );
}
