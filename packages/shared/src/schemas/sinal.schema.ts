import { z } from 'zod';

/**
 * Sinal (pagamento antecipado por Pix) para garantir o horário agendado pelo app.
 * Opcional e desligado por padrão: cada salão decide se cobra, em quais serviços
 * e de quem. A confirmação do Pix é manual (a recepção confere no banco).
 */

export const StatusSinal = {
  /** Aguardando o Pix; o horário fica reservado até `expiraEm`. */
  PENDENTE: 'PENDENTE',
  PAGO: 'PAGO',
  /** Cancelado no prazo com sinal pago: o salão precisa devolver. */
  A_DEVOLVER: 'A_DEVOLVER',
  DEVOLVIDO: 'DEVOLVIDO',
  /** O cliente faltou: o salão fica com o sinal. */
  RETIDO: 'RETIDO',
} as const;
export type StatusSinal = (typeof StatusSinal)[keyof typeof StatusSinal];

export const ROTULO_STATUS_SINAL: Record<StatusSinal, string> = {
  PENDENTE: 'Aguardando sinal',
  PAGO: 'Sinal pago',
  A_DEVOLVER: 'Sinal a devolver',
  DEVOLVIDO: 'Sinal devolvido',
  RETIDO: 'Sinal retido (falta)',
};

export const SINAL_SERVICOS = ['TODOS', 'ESCOLHIDOS'] as const;
export const SINAL_CLIENTES = ['TODOS', 'QUEM_FALTOU'] as const;
export const SINAL_TIPO_VALOR = ['FIXO', 'PERCENTUAL'] as const;

export const configSinalSchema = z
  .object({
    ativo: z.boolean(),
    /** Em quais serviços: todos ou só os marcados "exige sinal" no cadastro. */
    servicos: z.enum(SINAL_SERVICOS),
    /** De quem: todos ou só de quem já faltou (veja `faltasParaExigir`). */
    clientes: z.enum(SINAL_CLIENTES),
    faltasParaExigir: z.number().int().min(1).max(10),
    tipoValor: z.enum(SINAL_TIPO_VALOR),
    valorCentavos: z.number().int().min(100, 'Mínimo de R$ 1,00').max(1_000_000),
    /** 1000 = 10%. */
    percentualBps: z.number().int().min(500, 'Mínimo de 5%').max(10_000, 'Máximo de 100%'),
    /** Tempo para pagar; depois disso o horário volta a ficar livre. */
    prazoMinutos: z.number().int().min(10, 'Mínimo de 10 minutos').max(1440, 'Máximo de 24 horas'),
    chavePix: z.string().trim().max(77),
    /** Nome de quem recebe (vai no Pix; máx. 25 letras). */
    nomeRecebedor: z.string().trim().max(25),
    cidadeRecebedor: z.string().trim().max(15),
  })
  .refine((c) => !c.ativo || c.chavePix.length > 0, {
    path: ['chavePix'],
    message: 'Informe a chave Pix para receber o sinal',
  })
  .refine((c) => !c.ativo || c.nomeRecebedor.length >= 2, {
    path: ['nomeRecebedor'],
    message: 'Informe o nome de quem recebe',
  })
  .refine((c) => !c.ativo || c.cidadeRecebedor.length >= 2, {
    path: ['cidadeRecebedor'],
    message: 'Informe a cidade',
  });
export type ConfigSinalInput = z.infer<typeof configSinalSchema>;
export type ConfigSinal = ConfigSinalInput;

export const CONFIG_SINAL_PADRAO: ConfigSinal = {
  ativo: false,
  servicos: 'ESCOLHIDOS',
  clientes: 'TODOS',
  faltasParaExigir: 1,
  tipoValor: 'PERCENTUAL',
  valorCentavos: 3000,
  percentualBps: 3000,
  prazoMinutos: 30,
  chavePix: '',
  nomeRecebedor: '',
  cidadeRecebedor: '',
};

/** Sinal de um agendamento, como a agenda e o cliente veem. */
export interface SinalAgendamento {
  centavos: number;
  status: StatusSinal;
  /** ISO 8601; só enquanto PENDENTE. */
  expiraEm: string | null;
}

/** Sinais que pedem ação da equipe: aguardando confirmação ou a devolver. */
export interface SinalEmAberto {
  agendamentoId: string;
  inicio: string;
  cliente: { id: string; nome: string; telefone: string | null };
  servico: string;
  profissional: string;
  sinal: SinalAgendamento;
}
