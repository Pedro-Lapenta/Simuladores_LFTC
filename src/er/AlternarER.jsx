// As duas ferramentas da aba "Expressões regulares", lado a lado no cabeçalho
import { NavLink } from "react-router-dom";

export default function AlternarER() {
  return (
    <nav className="segmentado segmentado--links" aria-label="Ferramenta de expressões regulares">
      <NavLink to="/er" end className={({ isActive }) => (isActive ? "ativo" : "")}>Notação formal</NavLink>
      <NavLink to="/er/regex" className={({ isActive }) => (isActive ? "ativo" : "")}>Testador de REGEX</NavLink>
    </nav>
  );
}
