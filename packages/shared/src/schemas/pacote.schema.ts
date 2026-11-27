import { z } from 'zod';

/**
 * Pacote de serviços pré-pago (ex.: "4 escovas por R$ 160"). Vendido na comanda;
 * o cliente usa sessão a sessão, dentro da validade. A comissão sai em cada uso,
 * sobre o valor proporcional da sessão.
 */

export const pacoteSchema = z.object({
  nome: z.string().trim().min(2, 'Dê um nome ao pacote').max(80),
  descricao: z
    .string()
    .trim()
    .max(300)
    .transform((v) => v || null)
    .nullable()
    .default(null),
  precoCentavos: z.number('Informe o preço').int().min(100, 'Mínimo de R$ 1,00').max(10_000_000),
  validadeDias: z
    .number('Informe a validade')
    .int()
    .min(1, 'Mínimo de 1 dia')
    .max(730, 'Máximo de 2 anos'),
  itens: z
    .array(
      z.object({
        servicoId: z.uuid('Escolha o serviço'),
        quantidade: z.number().int().min(1, 'Mínimo de 1 sessão').max(100),
      }),
    )
    .min(1, 'Inclua pelo menos um serviço')
    .max(20)
    .refine(
      (l) => new Set(l.map((i) => i.servicoId)).size === l.length,
      'Serviço repetido no pacote',
    ),
  ativo: z.boolean().default(true),
});
export type PacoteInput = z.infer<typeof pacoteSchema>;

export interface PacoteDto {
  id: string;
  nome: string;
  descricao: string | null;
  precoCentavos: number;
  validadeDias: number;
  ativo: boolean;
  itens: { servicoId: string; servico: string; quantidade: number }[];
  /** Soma do preço avulso das sessões (para mostrar a economia). */
  valorAvulsoCentavos: number;
}

/** Pacote comprado por um cliente, com o saldo de cada serviço. */
export interface PacoteDoCliente {
  id: string;
  nome: string;
  /** ISO 8601 */
  compradoEm: string;
  validoAte: string;
  vencido: boolean;
  /** Todas as sessões já usadas. */
  esgotado: boolean;
  itens: {
    servicoId: string;
    servico: string;
    quantidade: number;
    usadas: number;
    restantes: number;
  }[];
}

/** "Meus pacotes" no app do cliente (todos os salões). */
export interface MeuPacote extends PacoteDoCliente {
  salao: { nome: string; slug: string };
}

/** Usar (ou deixar de usar) um pacote do cliente num serviço da comanda. */
export const usarPacoteItemSchema = z.object({
  /** null = cobra o serviço normalmente. */
  pacoteClienteId: z.uuid().nullable(),
});
export type UsarPacoteItemInput = z.infer<typeof usarPacoteItemSchema>;
