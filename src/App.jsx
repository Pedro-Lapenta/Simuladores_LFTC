import { useEffect } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import Inicio from "./Inicio.jsx";
import SimuladorER from "./er/SimuladorER.jsx";
import TestadorRegex from "./er/TestadorRegex.jsx";
import SimuladorGR from "./gr/SimuladorGR.jsx";
import SimuladorAF from "./af/SimuladorAF.jsx";

const TITULOS = {
  "/": "Simuladores de Linguagens Regulares",
  "/er": "Simulador de ER",
  "/er/regex": "Testador de REGEX",
  "/gr": "Simulador de GR",
  "/af": "Simulador de AF",
};

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = (TITULOS[pathname] ?? TITULOS["/"]) + " — LFTC";
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <a className="pular" href="#conteudo" onClick={(e) => { e.preventDefault(); document.getElementById("conteudo")?.focus(); }}>
        Pular para o conteúdo
      </a>
      <header className="topo">
        <div className="topo__wrap">
          <Link to="/" className="marca">
            <span className="mark" aria-hidden="true" />
            LFTC
          </Link>
          <nav className="topo__nav" aria-label="Seções do site">
            <NavLink to="/" end>Início</NavLink>
            <NavLink to="/er">Expressões regulares</NavLink>
            <NavLink to="/gr">Gramáticas regulares</NavLink>
            <NavLink to="/af">Autômatos finitos</NavLink>
          </nav>
        </div>
      </header>
      <div id="conteudo" tabIndex={-1} className="conteudo">
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/er" element={<SimuladorER />} />
        <Route path="/er/regex" element={<TestadorRegex />} />
        <Route path="/gr" element={<SimuladorGR />} />
        <Route path="/af" element={<SimuladorAF />} />
        <Route path="*" element={<Inicio />} />
      </Routes>
      </div>
      <footer className="rodape">
        <div className="rodape__wrap">
          <p className="rodape__nome"><span className="mark" aria-hidden="true" />LFTC</p>
          <p>Linguagens Formais e Teoria da Computação · UNESP Presidente Prudente · 2026</p>
        </div>
      </footer>
    </>
  );
}
