'use client';

import { useState, useTransition } from 'react';
import {
  formatarDocumento,
  REGIMES_SALAO,
  ROTULO_REGIME_SALAO,
  type FiscalSalaoInput,
  type RegimeSalao,
} from '@salonflow/shared';
import { salvarFiscalSalao } from '@/app/admin/(painel)/fiscal/actions';
import { Campo, classeBotaoPrimario, classeInput, MensagemForm } from '@/components/ui/campo';

export function FormFiscalSalao({ inicial }: { inicial: FiscalSalaoInput }) {
  const [d, setD] = useState({
    razaoSocial: inicial.razaoSocial ?? '',
    documento: formatarDocumento(inicial.documento ?? ''),
    inscricaoMunicipal: inicial.inscricaoMunicipal ?? '',
    regime: inicial.regime,
    inicioAtividadeEm: inicial.inicioAtividadeEm ?? '',
  });
  const [retorno, setRetorno] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendente, iniciar] = useTransition();

  const mudar = (campos: Partial<typeof d>) => {
    setRetorno(null);
    setD((x) => ({ ...x, ...campos }));
  };

  function salvar(evento: React.FormEvent) {
    evento.preventDefault();
    iniciar(async () => {
      const r = await salvarFiscalSalao(d);
      setRetorno(r.ok ? { ok: true, texto: 'Dados salvos.' } : { ok: false, texto: r.erro });
    });
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo rotulo="Razão social (ou nome)">
          <input
            value={d.razaoSocial}
            maxLength={160}
            onChange={(e) => mudar({ razaoSocial: e.target.value })}
            className={classeInput}
          />
        </Campo>
        <Campo rotulo="Regime">
          <select
            value={d.regime ?? ''}
            onChange={(e) => mudar({ regime: (e.target.value || null) as RegimeSalao | null })}
            className={classeInput}
          >
            <option value="">Não informado</option>
            {REGIMES_SALAO.map((r) => (
              <option key={r} value={r}>
                {ROTULO_REGIME_SALAO[r]}
              </option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="CNPJ ou CPF">
          <input
            value={d.documento}
            autoCapitalize="characters"
            autoComplete="off"
            onChange={(e) => mudar({ documento: e.target.value })}
            onBlur={() => setD((x) => ({ ...x, documento: formatarDocumento(x.documento) }))}
            className={classeInput}
          />
        </Campo>
        <Campo rotulo="Inscrição municipal (opcional)">
          <input
            value={d.inscricaoMunicipal}
            maxLength={30}
            onChange={(e) => mudar({ inscricaoMunicipal: e.target.value })}
            className={classeInput}
          />
        </Campo>
        {d.regime === 'MEI' && (
          <Campo rotulo="Abertura do MEI" ajuda="No ano de abertura, o teto é proporcional.">
            <input
              type="date"
              value={d.inicioAtividadeEm}
              onChange={(e) => mudar({ inicioAtividadeEm: e.target.value })}
              className={classeInput}
            />
          </Campo>
        )}
      </div>
      {retorno && <MensagemForm sucesso={retorno.ok} mensagem={retorno.texto} />}
      <button type="submit" disabled={pendente} className={`${classeBotaoPrimario} self-start`}>
        {pendente ? 'Salvando…' : 'Salvar dados do salão'}
      </button>
    </form>
  );
}
