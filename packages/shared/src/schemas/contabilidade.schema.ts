import { z } from 'zod';
import { formatarDocumento } from '../documento.js';
import { centavosParaTexto } from '../dinheiro.js';
import { ROTULO_FORMA_PAGAMENTO } from './comanda.schema.js';
import type {
  FaturamentoForma,
  FaturamentoPorTipo,
  MovimentosFaturamento,
  TotaisFaturamento,
} from './faturamento.schema.js';
import { ROTULO_FORMA_MOVIMENTO_CAIXA } from './financeiro.schema.js';
import {
  ROTULO_REGIME_PROFISSIONAL,
  ROTULO_REGIME_SALAO,
  type FiscalSalaoInput,
  type RegimeProfissional,
} from './fiscal.schema.js';

/** Mês do relatório: AAAA-MM. */
export const mesSchema = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/, 'Use o formato AAAA-MM');

export interface ContabilidadeProfissional {
  profissionalId: string;
  nome: string;
  regime: RegimeProfissional | null;
  documento: string | null;
  /** Teve contrato de parceria valendo em algum dia do mês. */
  temContrato: boolean;
  servicos: number;
  /** Valor dos serviços, antes do desconto da comanda. */
  valorCentavos: number;
  /** Comissão (cota-parte) do mês, paga ou a pagar. */
  comissaoCentavos: number;
}

/** Fechamento do mês para o contador. */
export interface RelatorioContador {
  mes: string;
  salao: FiscalSalaoInput & { nome: string };
  totais: TotaisFaturamento;
  /** Cobrado − comissões. */
  parteSalaoCentavos: number;
  porTipo: FaturamentoPorTipo;
  porForma: FaturamentoForma[];
  profissionais: ContabilidadeProfissional[];
  movimentos: MovimentosFaturamento;
}

/** "2026-12" -> "dezembro de 2026" */
export function mesPorExtenso(mes: string): string {
  return new Date(`${mes}-15T12:00:00Z`).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Valor que sai (zero continua zero, sem virar "-0"). */
const menos = (centavos: number) => 0 - centavos;

/** Linhas do resumo, iguais na tela e na planilha. */
export function resumoDoContador(r: RelatorioContador): { rotulo: string; centavos: number }[] {
  return [
    { rotulo: 'Serviços', centavos: r.porTipo.servicosCentavos },
    { rotulo: 'Produtos', centavos: r.porTipo.produtosCentavos },
    { rotulo: 'Pacotes vendidos', centavos: r.porTipo.pacotesCentavos },
    { rotulo: 'Descontos', centavos: menos(r.totais.descontosCentavos) },
    { rotulo: 'Total cobrado dos clientes', centavos: r.totais.cobradoCentavos },
    { rotulo: 'Parte dos profissionais', centavos: menos(r.totais.comissoesCentavos) },
    { rotulo: 'Parte do salão', centavos: r.parteSalaoCentavos },
    { rotulo: 'Taxas das maquininhas', centavos: menos(r.totais.taxasCentavos) },
  ];
}

/** Texto digitado por alguém: não pode virar fórmula ao abrir no Excel. */
const texto = (v: string | null) => (v && /^[=+\-@\t\r]/.test(v) ? `'${v}` : (v ?? ''));
const celula = (v: string | number) => {
  const s = String(v);
  return /[;"\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
const dataCurta = (d: string) => d.split('-').reverse().join('/');

/** CSV que o Excel em português abre direto (";", vírgula decimal e BOM). */
export function planilhaDoContador(r: RelatorioContador): string {
  const { salao } = r;
  const linhas: (string | number)[][] = [
    ['Relatório para o contador', mesPorExtenso(r.mes)],
    ['Salão', texto(salao.razaoSocial ?? salao.nome)],
    ['CNPJ ou CPF', formatarDocumento(salao.documento ?? '')],
    ['Inscrição municipal', texto(salao.inscricaoMunicipal)],
    ['Regime', salao.regime ? ROTULO_REGIME_SALAO[salao.regime] : 'Não informado'],
    [],
    ['Resumo', 'Valor (R$)'],
    ...resumoDoContador(r).map((l) => [l.rotulo, centavosParaTexto(l.centavos)]),
    [],
    ['Recebido por forma de pagamento', 'Valor (R$)', 'Taxas (R$)'],
    ...r.porForma.map((f) => [
      ROTULO_FORMA_PAGAMENTO[f.forma],
      centavosParaTexto(f.valorCentavos),
      centavosParaTexto(f.taxasCentavos),
    ]),
    [],
    [
      'Profissional',
      'CPF ou CNPJ',
      'Situação',
      'Contrato de parceria no mês',
      'Serviços',
      'Valor dos serviços (R$)',
      'Parte do profissional (R$)',
    ],
    ...r.profissionais.map((p) => [
      texto(p.nome),
      formatarDocumento(p.documento ?? ''),
      p.regime ? ROTULO_REGIME_PROFISSIONAL[p.regime] : 'Não informada',
      p.temContrato ? 'Sim' : 'Não',
      p.servicos,
      centavosParaTexto(p.valorCentavos),
      centavosParaTexto(p.comissaoCentavos),
    ]),
    [],
    ['Entradas e saídas avulsas do caixa', 'Tipo', 'Forma', 'Valor (R$)', 'Motivo'],
    ...r.movimentos.lista.map((m) => [
      dataCurta(m.data),
      m.tipo === 'ENTRADA' ? 'Entrada' : 'Saída',
      ROTULO_FORMA_MOVIMENTO_CAIXA[m.forma],
      centavosParaTexto(m.tipo === 'ENTRADA' ? m.valorCentavos : -m.valorCentavos),
      texto(m.motivo),
    ]),
  ];
  return `\uFEFF${linhas.map((l) => l.map(celula).join(';')).join('\r\n')}\r\n`;
}
