'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy } from 'lucide-react';
import { formatarPreco } from '@salonflow/shared';
import { classeBotaoPrimario } from '@/components/ui/campo';
import { horaLocal } from '@/lib/data-hora';

/** Sinal pendente: QR Code e Pix "copia e cola" para o cliente pagar. */
export function PixSinal({
  centavos,
  codigo,
  expiraEm,
  fuso,
}: {
  centavos: number;
  codigo: string;
  expiraEm: string | null;
  fuso: string;
}) {
  const [svg, setSvg] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    QRCode.toString(codigo, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' })
      .then(setSvg)
      .catch(() => setSvg(null));
  }, [codigo]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <div className="mt-2 flex flex-col gap-3 rounded-xl border border-alerta/30 bg-alerta-suave p-4 text-sm">
      <p>
        <strong>Pague o sinal de {formatarPreco(centavos)} por Pix</strong> para garantir o horário
        {expiraEm && <> até as {horaLocal(expiraEm, fuso)}</>}. Sem o pagamento, o horário é
        cancelado.
      </p>
      {svg && (
        <div
          className="mx-auto size-44 rounded-lg bg-white p-1"
          aria-label="QR Code do Pix"
          role="img"
          // SVG gerado localmente pela biblioteca qrcode a partir do código Pix.
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      )}
      <button type="button" onClick={copiar} className={classeBotaoPrimario}>
        {copiado ? (
          <>
            <Check className="size-4" aria-hidden /> Código copiado
          </>
        ) : (
          <>
            <Copy className="size-4" aria-hidden /> Copiar Pix copia e cola
          </>
        )}
      </button>
      <p className="text-xs text-suave">
        Abra o app do seu banco, escolha Pix › Copia e cola (ou leia o QR Code) e pague. O salão
        confirma o recebimento e o status muda para &ldquo;Sinal pago&rdquo;.
      </p>
    </div>
  );
}
