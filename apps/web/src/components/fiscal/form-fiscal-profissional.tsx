'use client';

import { useState, useTransition } from 'react';
import {
  formatarDocumento,
  formatarPreco,
  REGIMES_PROFISSIONAL,
  ROTULO_REGIME_PROFISSIONAL,
  type FiscalProfissional,
  type RegimeProfissional,
} from '@salonflow/shared';
import { salvarFiscalProfissional } from '@/app/admin/(painel)/fiscal/actions';
import {
  Campo,
  classeBotaoPrimario,
  classeBotaoSecundario,
  classeInput,
  MensagemForm,
} from '@/components/ui/campo';
import { Termometro } from './termometro';

const valoresDe = (p: FiscalProfissional) => ({
  regime: p.regime,
  documento: formatarDocumento(p.documento ?? ''),
  inicioAtividadeEm: p.inicioAtividadeEm ?? '',
});

/** Linha do profissional: situação, teto do ano e edição no próprio lugar. */
export function FormFiscalProfissional({ profissional: p }: { profissional: FiscalProfissional }) {
  const [editando, setEditando] = useState(false);
  const [d, setD] = useState(() => valoresDe(p));
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  function abrir() {
    setD(valoresDe(p));
    setErro(null);
    setEditando(true);
  }

  function salvar(evento: React.FormEvent) {
    evento.preventDefault();
    setErro(null);
    iniciar(async () => {
      const r = await salvarFiscalProfissional(p.profissionalId, d);
      if (r.ok) setEditando(false);
      else setErro(r.erro);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">
            {p.nome}
            {!p.ativo && <span className="font-normal text-suave"> · inativo</span>}
          </p>
          <p className="text-sm text-suave">
            {p.regime ? ROTULO_REGIME_PROFISSIONAL[p.regime] : 'Situação não informada'}
            {p.documento && ` · ${formatarDocumento(p.documento)}`}
          </p>
        </div>
        {!editando && (
          <button
            type="button"
            onClick={abrir}
            aria-label={`${p.regime ? 'Editar' : 'Informar'} dados fiscais de ${p.nome}`}
            className={classeBotaoSecundario}
          >
            {p.regime ? 'Editar' : 'Informar'}
          </button>
        )}
      </div>

      {p.termometro ? (
        <Termometro termometro={p.termometro} recebidoCentavos={p.recebidoCentavos} />
      ) : (
        <p className="text-sm text-suave">
          Comissões no ano:{' '}
          <strong className="text-foreground">{formatarPreco(p.recebidoCentavos)}</strong>
        </p>
      )}

      {editando && (
        <form onSubmit={salvar} className="flex flex-col gap-3 rounded-xl bg-nude/50 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo rotulo="Situação">
              <select
                value={d.regime ?? ''}
                onChange={(e) =>
                  setD({ ...d, regime: (e.target.value || null) as RegimeProfissional | null })
                }
                className={classeInput}
              >
                <option value="">Não informada</option>
                {REGIMES_PROFISSIONAL.map((r) => (
                  <option key={r} value={r}>
                    {ROTULO_REGIME_PROFISSIONAL[r]}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo rotulo="CPF ou CNPJ">
              <input
                value={d.documento}
                autoCapitalize="characters"
                autoComplete="off"
                onChange={(e) => setD({ ...d, documento: e.target.value })}
                onBlur={() => setD((x) => ({ ...x, documento: formatarDocumento(x.documento) }))}
                className={classeInput}
              />
            </Campo>
            {d.regime === 'MEI' && (
              <Campo rotulo="Abertura do MEI" ajuda="No ano de abertura, o teto é proporcional.">
                <input
                  type="date"
                  value={d.inicioAtividadeEm}
                  onChange={(e) => setD({ ...d, inicioAtividadeEm: e.target.value })}
                  className={classeInput}
                />
              </Campo>
            )}
          </div>
          {erro && <MensagemForm mensagem={erro} />}
          <div className="flex gap-2">
            <button type="submit" disabled={pendente} className={classeBotaoPrimario}>
              {pendente ? 'Salvando…' : 'Salvar'}
            </button>
            <button
              type="button"
              disabled={pendente}
              onClick={() => setEditando(false)}
              className={classeBotaoSecundario}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
