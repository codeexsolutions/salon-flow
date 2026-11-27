/**
 * Pix "copia e cola" estático (BR Code do Banco Central, padrão EMV), com valor
 * e identificador. Gerado aqui mesmo, sem serviço externo nem taxa: o dinheiro
 * cai direto na chave do salão e a confirmação é manual.
 */

export interface DadosPix {
  chave: string;
  /** Nome de quem recebe (máx. 25). */
  nome: string;
  /** Cidade de quem recebe (máx. 15). */
  cidade: string;
  valorCentavos: number;
  /** Identificador da cobrança (só letras e números, máx. 25). */
  referencia: string;
}

/** Remove acentos e caracteres fora do ASCII imprimível (o BR Code não aceita). */
function ascii(texto: string, max: number) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\x20-\x7E]/g, '')
    .trim()
    .slice(0, max);
}

function campo(id: string, valor: string) {
  return `${id}${String(valor.length).padStart(2, '0')}${valor}`;
}

/** CRC16-CCITT (polinômio 0x1021, valor inicial 0xFFFF), exigido no campo 63. */
export function crc16(texto: string): string {
  let crc = 0xffff;
  for (const char of texto) {
    crc ^= char.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function pixCopiaECola({ chave, nome, cidade, valorCentavos, referencia }: DadosPix) {
  const txid = referencia.replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';
  const corpo =
    campo('00', '01') +
    campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', chave.trim())) +
    campo('52', '0000') +
    campo('53', '986') +
    campo('54', (valorCentavos / 100).toFixed(2)) +
    campo('58', 'BR') +
    campo('59', ascii(nome, 25)) +
    campo('60', ascii(cidade, 15)) +
    campo('62', campo('05', txid)) +
    '6304';
  return corpo + crc16(corpo);
}
