/**
 * CPF e CNPJ. Desde 31/07/2026 o CNPJ pode ter letras nas 12 primeiras posições
 * (os 2 dígitos verificadores continuam numéricos).
 */

/** Só letras e números, em maiúsculas: é assim que o documento é guardado. */
export const limparDocumento = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '');

const FORMATO_CPF = /^\d{11}$/;
const FORMATO_CNPJ = /^[A-Z0-9]{12}\d{2}$/;

export const temFormatoCpf = (v: string) => FORMATO_CPF.test(v);
export const temFormatoCnpj = (v: string) => FORMATO_CNPJ.test(v);

/** Módulo 11: cada caractere vale o código ASCII menos 48 ("0" = 0, "A" = 17). */
function digitoVerificador(base: string, pesos: number[]): number {
  const soma = pesos.reduce((s, peso, i) => s + (base.charCodeAt(i) - 48) * peso, 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

const repetido = (v: string) => /^(.)\1*$/.test(v);
const PESOS_CPF = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_CNPJ = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

function digitosConferem(doc: string, pesos: number[]): boolean {
  const n = doc.length - 2;
  return (
    digitoVerificador(doc, pesos.slice(1)) === Number(doc[n]) &&
    digitoVerificador(doc, pesos) === Number(doc[n + 1])
  );
}

/** Formato e dígitos verificadores (aceita com ou sem pontuação). */
export function cpfValido(v: string): boolean {
  const doc = limparDocumento(v);
  return temFormatoCpf(doc) && !repetido(doc) && digitosConferem(doc, PESOS_CPF);
}

/** Formato e dígitos verificadores; aceita o CNPJ numérico e o com letras. */
export function cnpjValido(v: string): boolean {
  const doc = limparDocumento(v);
  return temFormatoCnpj(doc) && !repetido(doc) && digitosConferem(doc, PESOS_CNPJ);
}

export const documentoValido = (v: string) => cpfValido(v) || cnpjValido(v);

export function formatarDocumento(doc: string): string {
  const d = limparDocumento(doc);
  if (temFormatoCpf(d)) return d.replace(/(.{3})(.{3})(.{3})(.{2})/, '$1.$2.$3-$4');
  if (temFormatoCnpj(d)) return d.replace(/(.{2})(.{3})(.{3})(.{4})(.{2})/, '$1.$2.$3/$4-$5');
  return doc;
}
