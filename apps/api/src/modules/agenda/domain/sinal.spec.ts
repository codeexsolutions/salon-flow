import { CONFIG_SINAL_PADRAO, type ConfigSinal } from '@salonflow/shared';
import { crc16, pixCopiaECola } from './pix.js';
import { exigeSinal, sinalAoMudarStatus, valorDoSinal } from './sinal.js';

const ligado: ConfigSinal = {
  ...CONFIG_SINAL_PADRAO,
  ativo: true,
  chavePix: 'salao@exemplo.com',
  nomeRecebedor: 'Studio',
  cidadeRecebedor: 'Fortaleza',
};
const base = { config: ligado, servicoExigeSinal: true, clienteDispensado: false, faltas: 0 };

describe('exigeSinal', () => {
  it('não cobra com o sinal desligado ou sem chave Pix', () => {
    expect(exigeSinal({ ...base, config: { ...ligado, ativo: false } })).toBe(false);
    expect(exigeSinal({ ...base, config: { ...ligado, chavePix: '' } })).toBe(false);
  });

  it('só nos serviços marcados, quando o salão escolhe os serviços', () => {
    expect(exigeSinal(base)).toBe(true);
    expect(exigeSinal({ ...base, servicoExigeSinal: false })).toBe(false);
    const todos = { ...ligado, servicos: 'TODOS' as const };
    expect(exigeSinal({ ...base, config: todos, servicoExigeSinal: false })).toBe(true);
  });

  it('só de quem já faltou, quando configurado', () => {
    const faltosos = { ...ligado, clientes: 'QUEM_FALTOU' as const, faltasParaExigir: 2 };
    expect(exigeSinal({ ...base, config: faltosos, faltas: 1 })).toBe(false);
    expect(exigeSinal({ ...base, config: faltosos, faltas: 2 })).toBe(true);
  });

  it('cliente dispensado nunca paga', () => {
    expect(exigeSinal({ ...base, clienteDispensado: true })).toBe(false);
  });
});

describe('valorDoSinal', () => {
  it('calcula a porcentagem do preço', () => {
    expect(valorDoSinal({ ...ligado, percentualBps: 3000 }, 15_000)).toBe(4500);
    expect(valorDoSinal({ ...ligado, percentualBps: 3333 }, 10_000)).toBe(3333);
  });

  it('usa o valor fixo, sem passar do preço do serviço', () => {
    const fixo = { ...ligado, tipoValor: 'FIXO' as const, valorCentavos: 3000 };
    expect(valorDoSinal(fixo, 15_000)).toBe(3000);
    expect(valorDoSinal(fixo, 2000)).toBe(2000);
  });
});

describe('sinalAoMudarStatus', () => {
  it('cancelado: sinal pago vira "a devolver" e pendente some', () => {
    expect(sinalAoMudarStatus('CANCELADO', 'PAGO')).toBe('A_DEVOLVER');
    expect(sinalAoMudarStatus('CANCELADO', 'PENDENTE')).toBeNull();
  });

  it('falta: o salão fica com o sinal pago', () => {
    expect(sinalAoMudarStatus('FALTOU', 'PAGO')).toBe('RETIDO');
    expect(sinalAoMudarStatus('FALTOU', 'PENDENTE')).toBeNull();
  });

  it('não mexe em quem não tem sinal nem nos outros status', () => {
    expect(sinalAoMudarStatus('CANCELADO', null)).toBeUndefined();
    expect(sinalAoMudarStatus('CONCLUIDO', 'PAGO')).toBeUndefined();
    expect(sinalAoMudarStatus('CONFIRMADO', 'PENDENTE')).toBeUndefined();
  });
});

describe('Pix copia e cola', () => {
  it('CRC16-CCITT confere com o valor de referência', () => {
    expect(crc16('123456789')).toBe('29B1');
  });

  it('monta o BR Code com valor, nome sem acento e CRC válido', () => {
    const codigo = pixCopiaECola({
      chave: 'salao@exemplo.com',
      nome: 'Studio de Beleza São João',
      cidade: 'Fortaleza',
      valorCentavos: 4500,
      referencia: '3f2a-91bc',
    });
    expect(codigo.startsWith('000201')).toBe(true);
    expect(codigo).toContain('0014br.gov.bcb.pix0117salao@exemplo.com');
    expect(codigo).toContain('540545.00');
    expect(codigo).toContain('5925Studio de Beleza Sao Joao');
    expect(codigo).toContain('62120508' + '3f2a91bc');
    expect(codigo.slice(-4)).toBe(crc16(codigo.slice(0, -4)));
  });
});
