import { Link } from "react-router-dom";

const SECOES = [
  {
    para: "/er",
    titulo: "Expressões Regulares",
    tipo: "Formalismo declarativo",
    texto: "Escreva uma ER em notação formal (|, ·, *, ε, ∅), veja o AFND-ε gerado pela construção de Thompson e simule cadeias passo a passo.",
    extra: { para: "/er/regex", rotulo: "Testador de REGEX" },
  },
  {
    para: "/gr",
    titulo: "Gramáticas Regulares",
    tipo: "Formalismo gerativo",
    texto: "Defina G = (V, T, P, S), classifique em GLD, GLE, GLUD ou GLUE, acompanhe a derivação e a árvore de cada cadeia e converta a gramática em AF.",
  },
  {
    para: "/af",
    titulo: "Autômatos Finitos",
    tipo: "Formalismo operacional",
    texto: "Desenhe o diagrama de estados de um AFD ou AFND, edite e remova estados e transições, e simule entradas únicas ou múltiplas passo a passo.",
  },
];

export default function Inicio() {
  return (
    <main>
      <h1>Simuladores de Linguagens Regulares</h1>
      <p className="subtitulo">
        Os três formalismos equivalentes das linguagens regulares (Tipo 3 da Hierarquia de Chomsky): cada um tem a sua seção.
      </p>
      <div className="cartoes">
        {SECOES.map((s) => (
          <article key={s.para} className="cartao">
            <p className="tipo">{s.tipo}</p>
            <h2><Link to={s.para}>{s.titulo}</Link></h2>
            <p>{s.texto}</p>
            <p>
              <Link to={s.para} className="botao">Abrir simulador</Link>
              {s.extra && <> <Link to={s.extra.para}>{s.extra.rotulo}</Link></>}
            </p>
          </article>
        ))}
      </div>
    </main>
  );
}
