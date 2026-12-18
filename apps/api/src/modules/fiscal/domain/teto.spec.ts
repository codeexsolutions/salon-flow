import { describe, expect, it } from 'vitest';
import { termometroDoTeto } from './teto.js';

const teto = (regime: string, ano: number, inicio: string | null = null) =>
  termometroDoTeto(regime, ano, inicio, 0)?.tetoCentavos;

describe('termometroDoTeto', () => {
  it('usa o teto do ano', () => {
    expect(teto('MEI', 2026)).toBe(8_100_000);
    expect(teto('MEI', 2027)).toBe(11_000_000);
    expect(teto('MEI', 2028)).toBe(14_000_000);
    expect(teto('NANOEMPREENDEDOR', 2027)).toBe(5_500_000);
  });

  it('é proporcional no ano de abertura do MEI', () => {
    expect(teto('MEI', 2027, '2027-07-31')).toBe(5_500_000);
    expect(teto('MEI', 2027, '2027-01-10')).toBe(11_000_000);
    expect(teto('MEI', 2027, '2025-07-01')).toBe(11_000_000);
    expect(termometroDoTeto('MEI', 2027, '2027-07-01', 0)?.proporcional).toBe(true);
  });

  it('avisa a partir de 80% e acima do teto', () => {
    const situacao = (v: number) => termometroDoTeto('MEI', 2027, null, v)?.situacao;
    expect(situacao(8_799_999)).toBe('OK');
    expect(situacao(8_800_000)).toBe('ATENCAO');
    expect(situacao(11_000_000)).toBe('ATENCAO');
    expect(situacao(11_000_001)).toBe('ACIMA');
  });

  it('não acompanha os outros regimes', () => {
    expect(termometroDoTeto('EMPRESA', 2027, null, 1)).toBeNull();
    expect(termometroDoTeto(null, 2027, null, 1)).toBeNull();
  });
});
