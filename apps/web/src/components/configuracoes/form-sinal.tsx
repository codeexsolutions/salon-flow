'use client';

import { useState, useTransition } from 'react';
import {
  centavosParaTexto,
  formatarPercentual,
  formatarPreco,
  textoParaBps,
  textoParaCentavos,
  type ConfigSinal,
} from '@salonflow/shared';
import { salvarSinal } from '@/app/admin/(painel)/configuracoes/actions';
import { Campo, classeBotaoPrimario, classeInput, MensagemForm } from '@/components/ui/campo';
import { Secao } from '@/components/ui/secao';

/** Sinal por Pix ao agendar pelo app: opcional e desligado por padrão. */
export function FormSinal({ config }: { config: ConfigSinal }) {
  const [c, setC] = useState(config);
  const [valor, setValor] = useState(centavosParaTexto(config.valorCentavos));
  const [percentual, setPercentual] = useState(formatarPercentual(config.percentualBps));
  const [retorno, setRetorno] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendente, iniciar] = useTransition();

  const mudar = <K extends keyof ConfigSinal>(campo: K, v: ConfigSinal[K]) => {
    setRetorno(null);
    setC((x) => ({ ...x, [campo]: v }));
  };

  function salvar(evento: React.FormEvent) {
    evento.preventDefault();
    const dados = {
      ...c,
      valorCentavos: textoParaCentavos(valor) ?? 0,
      percentualBps: textoParaBps(percentual) ?? 0,
    };
    iniciar(async () => {
      const r = await salvarSinal(dados);
      if (r.ok) setC(r.dados);
      setRetorno(
        r.ok
          ? { ok: true, texto: dados.ativo ? 'Sinal ligado.' : 'Configuração salva.' }
          : { ok: false, texto: r.erro },
      );
    });
  }

  const exemplo =
    c.tipoValor === 'FIXO'
      ? `R$ ${valor || '0,00'} por horário`
      : `${percentual || '0'}% do serviço (ex.: ${formatarPreco(textoParaBps(percentual) ?? 0)} num serviço de R$ 100)`;

  return (
    <Secao
      titulo="Sinal por Pix"
      descricao="Opcional. Pede um sinal para garantir o horário marcado pelo app e reduzir as faltas."
    >
      <form onSubmit={salvar} className="flex flex-col gap-4 text-sm">
        <label className="flex items-start gap-2 rounded-xl border border-borda p-3">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={c.ativo}
            onChange={(e) => mudar('ativo', e.target.checked)}
          />
          <span>
            <span className="font-medium">Cobrar sinal ao agendar pelo app</span>
            <span className="block text-xs text-suave">
              Desligado, o cliente agenda normalmente, sem pagar nada antes. Horários marcados pela
              recepção nunca pedem sinal.
            </span>
          </span>
        </label>

        {c.ativo && (
          <>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 font-medium">Em quais serviços</legend>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={c.servicos === 'ESCOLHIDOS'}
                  onChange={() => mudar('servicos', 'ESCOLHIDOS')}
                />
                Só nos serviços marcados &ldquo;Pedir sinal&rdquo; (em Serviços)
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={c.servicos === 'TODOS'}
                  onChange={() => mudar('servicos', 'TODOS')}
                />
                Em todos os serviços
              </label>
            </fieldset>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 font-medium">De quem</legend>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={c.clientes === 'TODOS'}
                  onChange={() => mudar('clientes', 'TODOS')}
                />
                De todos os clientes
              </label>
              <label className="flex flex-wrap items-center gap-2">
                <input
                  type="radio"
                  checked={c.clientes === 'QUEM_FALTOU'}
                  onChange={() => mudar('clientes', 'QUEM_FALTOU')}
                />
                Só de quem já faltou
                {c.clientes === 'QUEM_FALTOU' && (
                  <span className="flex items-center gap-1 text-suave">
                    (a partir de
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={c.faltasParaExigir}
                      onChange={(e) => mudar('faltasParaExigir', Number(e.target.value))}
                      aria-label="Faltas para exigir sinal"
                      className={`${classeInput} w-16 py-1`}
                    />
                    {c.faltasParaExigir === 1 ? 'falta)' : 'faltas)'}
                  </span>
                )}
              </label>
              <p className="text-xs text-suave">
                Para não cobrar de um cliente específico, marque &ldquo;Dispensar sinal&rdquo; na
                ficha dele.
              </p>
            </fieldset>

            <div className="grid gap-3 sm:grid-cols-2">
              <Campo rotulo="Valor do sinal" ajuda={exemplo}>
                <div className="flex gap-2">
                  <select
                    value={c.tipoValor}
                    onChange={(e) => mudar('tipoValor', e.target.value as ConfigSinal['tipoValor'])}
                    aria-label="Tipo de valor"
                    className={`${classeInput} w-auto`}
                  >
                    <option value="PERCENTUAL">%</option>
                    <option value="FIXO">R$</option>
                  </select>
                  {c.tipoValor === 'FIXO' ? (
                    <input
                      inputMode="decimal"
                      value={valor}
                      onChange={(e) => setValor(e.target.value)}
                      aria-label="Valor fixo"
                      className={classeInput}
                    />
                  ) : (
                    <input
                      inputMode="decimal"
                      value={percentual}
                      onChange={(e) => setPercentual(e.target.value)}
                      aria-label="Porcentagem"
                      className={classeInput}
                    />
                  )}
                </div>
              </Campo>
              <Campo
                rotulo="Prazo para pagar (minutos)"
                ajuda="Se o sinal não for confirmado nesse tempo, o horário é cancelado e volta a ficar livre."
              >
                <input
                  type="number"
                  min={10}
                  max={1440}
                  step={5}
                  value={c.prazoMinutos}
                  onChange={(e) => mudar('prazoMinutos', Number(e.target.value))}
                  className={classeInput}
                />
              </Campo>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Campo
                rotulo="Chave Pix"
                ajuda="CPF/CNPJ só números, e-mail, chave aleatória ou celular no formato +5585999999999."
              >
                <input
                  value={c.chavePix}
                  maxLength={77}
                  onChange={(e) => mudar('chavePix', e.target.value)}
                  className={classeInput}
                />
              </Campo>
              <Campo rotulo="Nome de quem recebe" ajuda="Como está no banco (até 25 letras).">
                <input
                  value={c.nomeRecebedor}
                  maxLength={25}
                  onChange={(e) => mudar('nomeRecebedor', e.target.value)}
                  className={classeInput}
                />
              </Campo>
              <Campo rotulo="Cidade">
                <input
                  value={c.cidadeRecebedor}
                  maxLength={15}
                  onChange={(e) => mudar('cidadeRecebedor', e.target.value)}
                  className={classeInput}
                />
              </Campo>
            </div>

            <div className="rounded-xl bg-nude/50 p-3 text-xs text-suave">
              <p className="font-medium text-foreground">Como funciona</p>
              <ul className="mt-1 list-disc pl-4">
                <li>O cliente vê o valor antes de confirmar e recebe o Pix pronto para pagar.</li>
                <li>
                  Na agenda, o horário fica &ldquo;Aguardando sinal&rdquo;. Ao ver o Pix no banco,
                  toque em <b>Confirmar sinal</b>.
                </li>
                <li>Na comanda, o sinal já entra como pagamento Pix.</li>
                <li>
                  Cancelou no prazo: o sinal fica &ldquo;a devolver&rdquo;. Faltou: o salão fica com
                  ele.
                </li>
              </ul>
            </div>
          </>
        )}

        {retorno && <MensagemForm sucesso={retorno.ok} mensagem={retorno.texto} />}
        <button type="submit" disabled={pendente} className={`${classeBotaoPrimario} self-start`}>
          {pendente ? 'Salvando…' : 'Salvar sinal'}
        </button>
      </form>
    </Secao>
  );
}
