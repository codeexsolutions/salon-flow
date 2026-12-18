import { describe, expect, it } from 'vitest';
import { planilhaDoContador, type RelatorioContador } from './schemas/contabilidade.schema.js';

const relatorio: RelatorioContador = {
  mes: '2026-12',
  salao: {
    nome: 'Studio',
    razaoSocial: 'Studio; Beleza "X" LTDA',
    documento: '12ABC34501DE35',
    inscricaoMunicipal: null,
    regime: 'SIMPLES_NACIONAL',
    inicioAtividadeEm: null,
  },
  totais: {
    brutoCentavos: 130_000,
    descontosCentavos: 10_000,
    cobradoCentavos: 120_000,
    taxasCentavos: 2_550,
    liquidoCentavos: 117_450,
    comissoesCentavos: 50_000,
    custoProdutosCentavos: 0,
    resultadoCentavos: 67_450,
    comandas: 3,
    ticketMedioCentavos: 40_000,
  },
  parteSalaoCentavos: 70_000,
  porTipo: { servicosCentavos: 100_000, produtosCentavos: 10_000, pacotesCentavos: 20_000 },
  porForma: [{ forma: 'PIX', valorCentavos: 120_000, taxasCentavos: 0 }],
  profissionais: [
    {
      profissionalId: '1',
      nome: 'Ana',
      regime: 'MEI',
      documento: '11222333000181',
      temContrato: true,
      servicos: 4,
      valorCentavos: 100_000,
      comissaoCentavos: 50_000,
    },
  ],
  movimentos: {
    entradasCentavos: 0,
    saidasCentavos: 5_000,
    entradasPorForma: {},
    saidasPorForma: {},
    saldoCentavos: 0,
    lista: [
      {
        data: '2026-12-03',
        tipo: 'SAIDA',
        forma: 'PIX',
        valorCentavos: 5_000,
        motivo: '=HYPERLINK("x")',
      },
    ],
  },
};

describe('planilhaDoContador', () => {
  const linhas = planilhaDoContador(relatorio).split('\r\n');

  it('abre no Excel em português e protege separadores', () => {
    expect(linhas[0]).toBe('\uFEFFRelatório para o contador;dezembro de 2026');
    expect(linhas).toContain('Salão;"Studio; Beleza ""X"" LTDA"');
    expect(linhas).toContain('CNPJ ou CPF;12.ABC.345/01DE-35');
  });

  it('traz as partes com vírgula decimal', () => {
    expect(linhas).toContain('Total cobrado dos clientes;1200,00');
    expect(linhas).toContain('Parte dos profissionais;-500,00');
    expect(linhas).toContain('Parte do salão;700,00');
    expect(linhas).toContain('Ana;11.222.333/0001-81;MEI;Sim;4;1000,00;500,00');
  });

  it('não deixa um motivo virar fórmula', () => {
    expect(linhas).toContain('03/12/2026;Saída;Pix;-50,00;"\'=HYPERLINK(""x"")"');
  });
});
