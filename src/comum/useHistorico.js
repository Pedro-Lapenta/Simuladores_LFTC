// Estado com desfazer/refazer.
//   alterar(valorOuFuncao)                    -> registra o estado anterior no histórico
//   alterar(valorOuFuncao, { historico: false }) -> altera sem registrar (ex.: cada passo de um arrasto)

import { useCallback, useState } from "react";

const LIMITE = 100;

export default function useHistorico(inicial) {
  const [h, setH] = useState(() => ({ passado: [], presente: inicial, futuro: [] }));

  const alterar = useCallback((valor, { historico = true } = {}) => {
    setH((atual) => {
      const novo = typeof valor === "function" ? valor(atual.presente) : valor;
      if (novo === atual.presente) return atual;
      if (!historico) return { ...atual, presente: novo };
      return { passado: [...atual.passado.slice(-LIMITE + 1), atual.presente], presente: novo, futuro: [] };
    });
  }, []);

  const desfazer = useCallback(() => {
    setH((atual) => {
      if (!atual.passado.length) return atual;
      return {
        passado: atual.passado.slice(0, -1),
        presente: atual.passado[atual.passado.length - 1],
        futuro: [atual.presente, ...atual.futuro],
      };
    });
  }, []);

  const refazer = useCallback(() => {
    setH((atual) => {
      if (!atual.futuro.length) return atual;
      return { passado: [...atual.passado, atual.presente], presente: atual.futuro[0], futuro: atual.futuro.slice(1) };
    });
  }, []);

  return {
    valor: h.presente,
    alterar,
    desfazer,
    refazer,
    podeDesfazer: h.passado.length > 0,
    podeRefazer: h.futuro.length > 0,
  };
}
