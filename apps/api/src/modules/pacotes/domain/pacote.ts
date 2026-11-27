import { ratear } from '../../comissoes/domain/calculo.js';

const DIA_MS = 24 * 3600_000;

/**
 * Valor de cada sessão do pacote: o preço pago é dividido entre os serviços pelo
 * peso do preço avulso × quantidade, e cada parte pelas sessões. É a base da
 * comissão quando a sessão é usada.
 */
export function valoresDasSessoes(
  precoPagoCentavos: number,
  itens: { servicoId: string; quantidade: number; precoAvulsoCentavos: number }[],
): Map<string, number> {
  // Serviço sem preço ainda conta pelas sessões (peso mínimo de 1 centavo).
  const pesos = itens.map((i) => Math.max(i.precoAvulsoCentavos, 1) * i.quantidade);
  const partes = ratear(precoPagoCentavos, pesos);
  return new Map(itens.map((i, k) => [i.servicoId, Math.round(partes[k] / i.quantidade)]));
}

export function validoAte(compradoEm: Date, validadeDias: number): Date {
  return new Date(compradoEm.getTime() + validadeDias * DIA_MS);
}

export type RecusaUso = 'VENCIDO' | 'SEM_SALDO' | 'SERVICO_FORA_DO_PACOTE';

/** Se uma sessão do serviço pode ser usada agora. */
export function recusaDeUso(
  pacote: { validoAte: Date },
  item: { quantidade: number; usadas: number } | undefined,
  agora: Date,
): RecusaUso | null {
  if (!item) return 'SERVICO_FORA_DO_PACOTE';
  if (pacote.validoAte.getTime() < agora.getTime()) return 'VENCIDO';
  if (item.usadas >= item.quantidade) return 'SEM_SALDO';
  return null;
}

export const MENSAGEM_RECUSA_USO: Record<RecusaUso, string> = {
  VENCIDO: 'Este pacote está vencido.',
  SEM_SALDO: 'Este pacote não tem mais sessões deste serviço.',
  SERVICO_FORA_DO_PACOTE: 'Este serviço não faz parte do pacote.',
};
