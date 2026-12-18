import type { TermometroTeto } from '@salonflow/shared';

const MESES_NO_ANO = 12;
const ATENCAO_BPS = 8_000;
const LIMITE_BPS = 10_000;

/**
 * Teto anual do MEI (LC 123/2006, com a LC 238/2026). O valor de 2028 depende das
 * leis orçamentárias: conferir no fim de 2027.
 */
function tetoMei(ano: number): number {
  if (ano >= 2028) return 14_000_000;
  if (ano === 2027) return 11_000_000;
  return 8_100_000;
}

/** Mês de abertura conta inteiro: aberto em julho = 6 meses. */
function mesesDeAtividade(ano: number, inicioEm: string | null): number {
  if (!inicioEm || Number(inicioEm.slice(0, 4)) !== ano) return MESES_NO_ANO;
  return MESES_NO_ANO + 1 - Number(inicioEm.slice(5, 7));
}

/** null = regime sem teto acompanhado (CNPJ técnico, empresa, empregado...). */
export function termometroDoTeto(
  regime: string | null,
  ano: number,
  inicioAtividadeEm: string | null,
  recebidoCentavos: number,
): TermometroTeto | null {
  if (regime !== 'MEI' && regime !== 'NANOEMPREENDEDOR') return null;

  const meses = regime === 'MEI' ? mesesDeAtividade(ano, inicioAtividadeEm) : MESES_NO_ANO;
  // Nanoempreendedor: metade do teto do MEI.
  const tetoCentavos =
    regime === 'MEI' ? Math.round((tetoMei(ano) * meses) / MESES_NO_ANO) : tetoMei(ano) / 2;
  const percentualBps = Math.floor((recebidoCentavos * LIMITE_BPS) / tetoCentavos);

  return {
    tetoCentavos,
    percentualBps,
    situacao:
      recebidoCentavos > tetoCentavos ? 'ACIMA' : percentualBps >= ATENCAO_BPS ? 'ATENCAO' : 'OK',
    proporcional: meses < MESES_NO_ANO,
  };
}
