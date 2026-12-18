import { describe, expect, it } from 'vitest';
import { contratoValeuNoPeriodo, diasDoMes } from './mes.js';

describe('mês do contador', () => {
  it('encontra o último dia', () => {
    expect(diasDoMes('2026-12')).toEqual({ de: '2026-12-01', ate: '2026-12-31' });
    expect(diasDoMes('2028-02').ate).toBe('2028-02-29');
  });

  it('considera o contrato que valeu em parte do mês', () => {
    const mes = diasDoMes('2026-12');
    const valeu = (status: string, inicioEm: string, encerradoEm: string | null = null) =>
      contratoValeuNoPeriodo({ status, inicioEm, encerradoEm }, mes);
    expect(valeu('ATIVO', '2026-12-31')).toBe(true);
    expect(valeu('ATIVO', '2027-01-01')).toBe(false);
    expect(valeu('ENCERRADO', '2026-01-01', '2026-12-01')).toBe(true);
    expect(valeu('ENCERRADO', '2026-01-01', '2026-11-30')).toBe(false);
    expect(valeu('RASCUNHO', '2026-01-01')).toBe(false);
  });
});
