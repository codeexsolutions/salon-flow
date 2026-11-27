import type { AgendamentoAgenda, SinalAgendamento } from '@salonflow/shared';
import type { Agendamento } from '../../generated/prisma/client.js';

type AgendamentoComDetalhes = Agendamento & {
  cliente: { id: string; nome: string; telefone: string | null };
  servico: { id: string; nome: string };
};

export function paraSinal(
  a: Pick<Agendamento, 'sinalCentavos' | 'sinalStatus' | 'sinalExpiraEm'>,
): SinalAgendamento | null {
  if (a.sinalStatus === null || a.sinalCentavos === null) return null;
  return {
    centavos: a.sinalCentavos,
    status: a.sinalStatus,
    expiraEm: a.sinalStatus === 'PENDENTE' ? (a.sinalExpiraEm?.toISOString() ?? null) : null,
  };
}

export function paraAgendamentoAgenda(a: AgendamentoComDetalhes): AgendamentoAgenda {
  return {
    id: a.id,
    inicio: a.inicio.toISOString(),
    fim: a.fim.toISOString(),
    status: a.status,
    origem: a.origem,
    precoCentavos: a.precoCentavos,
    observacoes: a.observacoes,
    profissionalId: a.profissionalId,
    cliente: a.cliente,
    servico: a.servico,
    sinal: paraSinal(a),
  };
}
