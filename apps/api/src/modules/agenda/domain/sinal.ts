import type { ConfigSinal, StatusAgendamento, StatusSinal } from '@salonflow/shared';

export interface SituacaoSinal {
  config: ConfigSinal;
  servicoExigeSinal: boolean;
  clienteDispensado: boolean;
  /** Faltas do cliente neste salão. */
  faltas: number;
}

/** Se o agendamento feito pelo app precisa de sinal. */
export function exigeSinal({
  config,
  servicoExigeSinal,
  clienteDispensado,
  faltas,
}: SituacaoSinal): boolean {
  if (!config.ativo || !config.chavePix || clienteDispensado) return false;
  if (config.servicos === 'ESCOLHIDOS' && !servicoExigeSinal) return false;
  if (config.clientes === 'QUEM_FALTOU' && faltas < config.faltasParaExigir) return false;
  return true;
}

/** Valor do sinal: fixo (nunca acima do preço) ou porcentagem do preço, em centavos. */
export function valorDoSinal(config: ConfigSinal, precoCentavos: number): number {
  const valor =
    config.tipoValor === 'FIXO'
      ? config.valorCentavos
      : Math.round((precoCentavos * config.percentualBps) / 10_000);
  return Math.max(0, Math.min(valor, precoCentavos));
}

/**
 * O que acontece com o sinal quando o atendimento muda de status:
 * cancelado com sinal pago → devolver; falta com sinal pago → o salão fica com ele;
 * sinal ainda pendente deixa de existir. `undefined` = não muda.
 */
export function sinalAoMudarStatus(
  status: StatusAgendamento,
  sinal: StatusSinal | null,
): StatusSinal | null | undefined {
  if (!sinal) return undefined;
  if (status === 'CANCELADO') {
    if (sinal === 'PAGO') return 'A_DEVOLVER';
    if (sinal === 'PENDENTE') return null;
  }
  if (status === 'FALTOU') {
    if (sinal === 'PAGO') return 'RETIDO';
    if (sinal === 'PENDENTE') return null;
  }
  return undefined;
}
