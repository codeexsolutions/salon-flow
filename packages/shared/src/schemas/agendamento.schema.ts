import { z } from 'zod';
import type { OrigemAgendamento, StatusAgendamento } from '../enums.js';
import type { IntervaloJornada } from './profissional.schema.js';
import type { SinalAgendamento } from './sinal.schema.js';
import { dataHoraLocalSchema, dataLocalSchema } from './comum.schema.js';

export const criarAgendamentoSchema = z.object({
  clienteId: z.uuid('Escolha o cliente'),
  servicoId: z.uuid('Escolha o serviço'),
  profissionalId: z.uuid('Escolha o profissional'),
  /** Horário local do salão. */
  inicio: dataHoraLocalSchema,
  observacoes: z.string().trim().max(500).optional(),
  /** Encaixe: permite marcar fora da jornada/folga (nunca sobre outro agendamento). */
  encaixe: z.boolean().default(false),
});
export type CriarAgendamentoInput = z.infer<typeof criarAgendamentoSchema>;

export const remarcarAgendamentoSchema = z.object({
  inicio: dataHoraLocalSchema,
  profissionalId: z.uuid().optional(),
  encaixe: z.boolean().default(false),
});
export type RemarcarAgendamentoInput = z.infer<typeof remarcarAgendamentoSchema>;

export const alterarStatusAgendamentoSchema = z.object({
  status: z.enum(['CONFIRMADO', 'CONCLUIDO', 'CANCELADO', 'FALTOU']),
});
export type AlterarStatusAgendamentoInput = z.infer<typeof alterarStatusAgendamentoSchema>;

export const horariosLivresQuerySchema = z.object({
  servicoId: z.uuid(),
  data: dataLocalSchema,
  /** Sem profissional = todos os que fazem o serviço. */
  profissionalId: z.uuid().optional(),
});
export type HorariosLivresQuery = z.infer<typeof horariosLivresQuerySchema>;

export interface AgendamentoAgenda {
  id: string;
  /** ISO 8601 (UTC) */
  inicio: string;
  fim: string;
  status: StatusAgendamento;
  origem: OrigemAgendamento;
  precoCentavos: number;
  observacoes: string | null;
  profissionalId: string;
  cliente: { id: string; nome: string; telefone: string | null };
  servico: { id: string; nome: string };
  /** null = horário sem sinal. */
  sinal: SinalAgendamento | null;
}

export interface ProfissionalNaAgenda {
  id: string;
  nome: string;
  corAgenda: string;
  /** Jornada do dia consultado (HH:MM, horário do salão). */
  jornada: Omit<IntervaloJornada, 'diaSemana'>[];
}

export interface BloqueioNaAgenda {
  id: string;
  profissionalId: string;
  inicio: string;
  fim: string;
  motivo: string | null;
}

/** Resposta de GET /agenda?data=AAAA-MM-DD */
export interface AgendaDia {
  data: string;
  fusoHorario: string;
  profissionais: ProfissionalNaAgenda[];
  agendamentos: AgendamentoAgenda[];
  bloqueios: BloqueioNaAgenda[];
}

export interface HorarioLivre {
  /** ISO 8601 (UTC) */
  inicio: string;
  /** Mesmo horário em AAAA-MM-DDTHH:MM local, pronto para enviar ao agendar. */
  inicioLocal: string;
}

export interface HorariosLivresProfissional {
  profissionalId: string;
  nome: string;
  precoCentavos: number;
  duracaoMin: number;
  horarios: HorarioLivre[];
}

/** Agendamento feito pelo próprio cliente no app (sem encaixe, sem observação livre). */
export const agendarPeloAppSchema = z.object({
  servicoId: z.uuid(),
  profissionalId: z.uuid(),
  inicio: dataHoraLocalSchema,
});
export type AgendarPeloAppInput = z.infer<typeof agendarPeloAppSchema>;

/** Serviço como o cliente vê na página do salão. */
export interface ServicoOnline {
  id: string;
  nome: string;
  descricao: string | null;
  categoria: string | null;
  /** Valores do serviço; cada profissional pode ter os próprios. */
  precoCentavos: number;
  /** Preço "a partir de" (o valor final sai no atendimento). */
  precoAPartirDe: boolean;
  duracaoMin: number;
  profissionais: { id: string; nome: string; precoCentavos: number; duracaoMin: number }[];
  /**
   * Sinal cobrado de qualquer cliente neste serviço (pelo preço do serviço).
   * null = sem sinal, ou só para quem já faltou (o cliente vê ao agendar).
   */
  sinalCentavos: number | null;
}

/** Agendamento na lista "Meus agendamentos" do cliente (todos os salões). */
export interface MeuAgendamento {
  id: string;
  inicio: string;
  fim: string;
  status: StatusAgendamento;
  precoCentavos: number;
  salao: { nome: string; slug: string; fusoHorario: string; telefone: string | null };
  servico: { nome: string };
  profissional: { nome: string };
  /** Se o cliente ainda pode cancelar pelo app. */
  podeCancelar: boolean;
  /** Pix "copia e cola" só enquanto o sinal está pendente. */
  sinal: (SinalAgendamento & { pixCopiaECola: string | null }) | null;
}
