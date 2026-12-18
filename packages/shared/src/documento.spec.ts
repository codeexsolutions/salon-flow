import { describe, expect, it } from 'vitest';
import { cnpjValido, cpfValido, formatarDocumento, limparDocumento } from './documento.js';

describe('documento', () => {
  it('valida CPF pelos dígitos', () => {
    expect(cpfValido('529.982.247-25')).toBe(true);
    expect(cpfValido('529.982.247-24')).toBe(false);
    expect(cpfValido('111.111.111-11')).toBe(false);
  });

  it('valida CNPJ numérico', () => {
    expect(cnpjValido('11.222.333/0001-81')).toBe(true);
    expect(cnpjValido('11.222.333/0001-80')).toBe(false);
    expect(cnpjValido('00000000000000')).toBe(false);
  });

  it('valida CNPJ com letras (exemplo da Receita Federal)', () => {
    expect(cnpjValido('12.ABC.345/01DE-35')).toBe(true);
    expect(cnpjValido('12.abc.345/01de-35')).toBe(true);
    expect(cnpjValido('12.ABC.345/01DE-36')).toBe(false);
  });

  it('limpa e formata sem perder as letras', () => {
    expect(limparDocumento('12.abc.345/01de-35')).toBe('12ABC34501DE35');
    expect(formatarDocumento('12ABC34501DE35')).toBe('12.ABC.345/01DE-35');
    expect(formatarDocumento('52998224725')).toBe('529.982.247-25');
  });
});
