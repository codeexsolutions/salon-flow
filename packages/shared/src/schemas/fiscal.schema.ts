import { z } from 'zod';
import { cnpjValido, cpfValido, documentoValido, limparDocumento } from '../documento.js';

/** Situação fiscal do profissional. */
export const REGIMES_PROFISSIONAL = [
  'NANOEMPREENDEDOR',
  'MEI',
  'CNPJ_TECNICO',
  'EMPRESA',
  'EMPREGADO',
] as const;
export type RegimeProfissional = (typeof REGIMES_PROFISSIONAL)[number];

export const ROTULO_REGIME_PROFISSIONAL: Record<RegimeProfissional, string> = {
  NANOEMPREENDEDOR: 'Autônomo (nanoempreendedor)',
  MEI: 'MEI',
  CNPJ_TECNICO: 'Autônomo com CNPJ técnico',
  EMPRESA: 'Empresa (ME ou outra)',
  EMPREGADO: 'Empregado (CLT)',
};

/** Regime tributário do salão. */
export const REGIMES_SALAO = [
  'NANOEMPREENDEDOR',
  'MEI',
  'SIMPLES_NACIONAL',
  'LUCRO_PRESUMIDO',
  'LUCRO_REAL',
] as const;
export type RegimeSalao = (typeof REGIMES_SALAO)[number];

export const ROTULO_REGIME_SALAO: Record<RegimeSalao, string> = {
  NANOEMPREENDEDOR: 'Autônomo (nanoempreendedor)',
  MEI: 'MEI',
  SIMPLES_NACIONAL: 'Simples Nacional',
  LUCRO_PRESUMIDO: 'Lucro presumido',
  LUCRO_REAL: 'Lucro real',
};

/** Regimes em que a pessoa trabalha só com o CPF. */
const REGIMES_COM_CPF: string[] = ['NANOEMPREENDEDOR', 'EMPREGADO'];

const vazioParaNull = (v: string) => (v === '' ? null : v);

const documentoOpcional = z
  .string()
  .transform(limparDocumento)
  .refine((v) => v === '' || documentoValido(v), 'CPF ou CNPJ inválido: confira os números')
  .transform(vazioParaNull)
  .nullable();

const dataOpcional = z
  .union([z.literal(''), z.iso.date()], 'Data inválida')
  .transform(vazioParaNull)
  .nullable();

/** O documento precisa combinar com o regime (MEI tem CNPJ, nano usa CPF). */
function conferirDocumento(
  d: { regime: string | null; documento: string | null },
  ctx: z.RefinementCtx,
) {
  if (!d.regime || !d.documento) return;
  const pedeCpf = REGIMES_COM_CPF.includes(d.regime);
  if (pedeCpf ? cpfValido(d.documento) : cnpjValido(d.documento)) return;
  ctx.addIssue({
    code: 'custom',
    path: ['documento'],
    message: pedeCpf ? 'Nesta situação, informe o CPF' : 'Nesta situação, informe o CNPJ',
  });
}

export const fiscalSalaoSchema = z
  .object({
    razaoSocial: z.string().trim().max(160).transform(vazioParaNull).nullable(),
    documento: documentoOpcional,
    inscricaoMunicipal: z.string().trim().max(30).transform(vazioParaNull).nullable(),
    regime: z.enum(REGIMES_SALAO).nullable(),
    /** Abertura do CNPJ: no primeiro ano o teto do MEI é proporcional. */
    inicioAtividadeEm: dataOpcional,
  })
  .superRefine(conferirDocumento);
export type FiscalSalaoInput = z.infer<typeof fiscalSalaoSchema>;

export const fiscalProfissionalSchema = z
  .object({
    regime: z.enum(REGIMES_PROFISSIONAL).nullable(),
    documento: documentoOpcional,
    inicioAtividadeEm: dataOpcional,
  })
  .superRefine(conferirDocumento);
export type FiscalProfissionalInput = z.infer<typeof fiscalProfissionalSchema>;

export type SituacaoTeto = 'OK' | 'ATENCAO' | 'ACIMA';

/** Quanto do teto anual já foi usado (só o que passou por este salão). */
export interface TermometroTeto {
  tetoCentavos: number;
  percentualBps: number;
  situacao: SituacaoTeto;
  /** Teto reduzido porque o MEI abriu neste ano. */
  proporcional: boolean;
}

export interface FiscalSalao extends FiscalSalaoInput {
  /** Total cobrado dos clientes no ano, nas comandas fechadas. */
  recebidoCentavos: number;
  /** null = regime sem teto acompanhado aqui. */
  termometro: TermometroTeto | null;
}

export interface FiscalProfissional extends FiscalProfissionalInput {
  profissionalId: string;
  nome: string;
  ativo: boolean;
  /** Comissões (cota-parte) do ano neste salão. */
  recebidoCentavos: number;
  termometro: TermometroTeto | null;
}

export interface PainelFiscal {
  ano: number;
  salao: FiscalSalao;
  profissionais: FiscalProfissional[];
}
