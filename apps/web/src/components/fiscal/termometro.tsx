import { formatarPreco, type SituacaoTeto, type TermometroTeto } from '@salonflow/shared';

const APARENCIA: Record<SituacaoTeto, { barra: string; texto: string; aviso: string | null }> = {
  OK: { barra: 'bg-sucesso', texto: 'text-suave', aviso: null },
  ATENCAO: {
    barra: 'bg-alerta',
    texto: 'text-alerta',
    aviso: 'Perto do teto. Planeje com o contador antes de ultrapassar.',
  },
  ACIMA: {
    barra: 'bg-perigo',
    texto: 'text-perigo',
    aviso: 'Passou do teto do ano. Fale com o contador agora: pode ser preciso mudar de regime.',
  },
};

/** Quanto do teto anual (MEI ou nanoempreendedor) já foi usado. */
export function Termometro({
  termometro: t,
  recebidoCentavos,
  observacao,
}: {
  termometro: TermometroTeto;
  recebidoCentavos: number;
  observacao?: string;
}) {
  const { barra, texto, aviso } = APARENCIA[t.situacao];
  const percentual = Math.floor(t.percentualBps / 100);

  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <div className="flex flex-wrap justify-between gap-x-3">
        <span>
          <strong>{formatarPreco(recebidoCentavos)}</strong> de {formatarPreco(t.tetoCentavos)}
          {t.proporcional && ' (teto proporcional)'}
        </span>
        <span className={`font-medium ${texto}`}>{percentual}% do teto</span>
      </div>
      <div
        role="meter"
        aria-label="Teto anual usado"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(percentual, 100)}
        aria-valuetext={`${percentual}% do teto`}
        className="h-2 overflow-hidden rounded-full bg-nude"
      >
        <div
          className={`h-full rounded-full ${barra}`}
          style={{ width: `${Math.min(percentual, 100)}%` }}
        />
      </div>
      {aviso && <p className={texto}>{aviso}</p>}
      {observacao && <p className="text-xs text-suave">{observacao}</p>}
    </div>
  );
}
