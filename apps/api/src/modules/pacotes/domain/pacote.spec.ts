import { recusaDeUso, validoAte, valoresDasSessoes } from './pacote.js';

describe('valoresDasSessoes', () => {
  it('divide o preço pelas sessões de um serviço só', () => {
    const v = valoresDasSessoes(16_000, [
      { servicoId: 'escova', quantidade: 4, precoAvulsoCentavos: 5000 },
    ]);
    expect(v.get('escova')).toBe(4000);
  });

  it('reparte entre serviços pelo preço avulso', () => {
    // Avulso: 2 × 100 + 1 × 200 = 400; pacote por 300 (75%).
    const v = valoresDasSessoes(30_000, [
      { servicoId: 'corte', quantidade: 2, precoAvulsoCentavos: 10_000 },
      { servicoId: 'quimica', quantidade: 1, precoAvulsoCentavos: 20_000 },
    ]);
    expect(v.get('corte')).toBe(7500);
    expect(v.get('quimica')).toBe(15_000);
  });

  it('serviço sem preço ainda recebe uma parte', () => {
    const v = valoresDasSessoes(1000, [
      { servicoId: 'a', quantidade: 1, precoAvulsoCentavos: 0 },
      { servicoId: 'b', quantidade: 1, precoAvulsoCentavos: 0 },
    ]);
    expect(v.get('a')! + v.get('b')!).toBe(1000);
  });
});

describe('recusaDeUso', () => {
  const agora = new Date('2026-11-27T12:00:00Z');
  const valido = { validoAte: new Date('2026-12-27T12:00:00Z') };

  it('aceita com saldo e dentro da validade', () => {
    expect(recusaDeUso(valido, { quantidade: 4, usadas: 3 }, agora)).toBeNull();
  });

  it('recusa sem saldo, vencido ou serviço fora do pacote', () => {
    expect(recusaDeUso(valido, { quantidade: 4, usadas: 4 }, agora)).toBe('SEM_SALDO');
    expect(
      recusaDeUso(
        { validoAte: new Date('2026-11-26T12:00:00Z') },
        { quantidade: 4, usadas: 0 },
        agora,
      ),
    ).toBe('VENCIDO');
    expect(recusaDeUso(valido, undefined, agora)).toBe('SERVICO_FORA_DO_PACOTE');
  });

  it('validade conta dias corridos a partir da compra', () => {
    expect(validoAte(agora, 30).toISOString()).toBe('2026-12-27T12:00:00.000Z');
  });
});
