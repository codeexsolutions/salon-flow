'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import {
  formatarPreco,
  montarMensagem,
  ROTULO_STATUS_SINAL,
  type AgendamentoAgenda,
  type ProfissionalNaAgenda,
} from '@salonflow/shared';
import {
  acaoSinal,
  alterarStatusAgendamento,
  remarcarAgendamento,
} from '@/app/admin/(painel)/agenda/actions';
import { abrirComandaDoAgendamento } from '@/app/admin/(painel)/comandas/actions';
import { ACOES_STATUS, linkWhatsApp, ROTULO_STATUS } from '@/lib/agenda';
import { dataLocal, dataPorExtenso, horaLocal } from '@/lib/data-hora';
import { classeBotaoPrimario, classeBotaoSecundario, classeInput } from '@/components/ui/campo';

/** Detalhes de um atendimento: contato, status e remarcação. */
export function DetalheAgendamento({
  agendamento,
  profissionais,
  fusoHorario,
  lembrete,
  aoConcluir,
}: {
  agendamento: AgendamentoAgenda;
  profissionais: ProfissionalNaAgenda[];
  fusoHorario: string;
  lembrete: { modelo: string; salao: string };
  aoConcluir: () => void;
}) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [remarcando, setRemarcando] = useState(false);

  const profissional = profissionais.find((p) => p.id === agendamento.profissionalId);
  const whatsapp = agendamento.cliente.telefone && linkWhatsApp(agendamento.cliente.telefone);
  const textoLembrete = montarMensagem(lembrete.modelo, {
    nome: agendamento.cliente.nome.trim().split(/\s+/)[0],
    salao: lembrete.salao,
    servico: agendamento.servico.nome,
    profissional: profissional?.nome,
    data: dataPorExtenso(dataLocal(agendamento.inicio, fusoHorario)),
    hora: horaLocal(agendamento.inicio, fusoHorario),
  });
  const acoes = ACOES_STATUS[agendamento.status];

  function mudarStatus(status: (typeof acoes)[number]['status']) {
    if (status === 'CANCELADO' && !confirm('Cancelar este agendamento?')) return;
    setErro(null);
    iniciar(async () => {
      const r = await alterarStatusAgendamento(agendamento.id, status);
      if (r.ok) aoConcluir();
      else setErro(r.erro);
    });
  }

  function sinal(acao: 'confirmar' | 'devolvido') {
    setErro(null);
    iniciar(async () => {
      const r = await acaoSinal(agendamento.id, acao);
      if (r.ok) aoConcluir();
      else setErro(r.erro);
    });
  }

  function abrirComanda() {
    setErro(null);
    iniciar(async () => {
      const r = await abrirComandaDoAgendamento(agendamento.id);
      if (r.ok) router.push(`/admin/comandas/${r.dados}`);
      else setErro(r.erro);
    });
  }

  const podeAbrirComanda = ['AGENDADO', 'CONFIRMADO', 'CONCLUIDO'].includes(agendamento.status);

  function remarcar(formData: FormData) {
    setErro(null);
    iniciar(async () => {
      const r = await remarcarAgendamento(agendamento.id, {
        inicio: `${formData.get('data')}T${formData.get('hora')}`,
        profissionalId: formData.get('profissionalId'),
        encaixe: formData.get('encaixe') === 'on',
      });
      if (r.ok) aoConcluir();
      else setErro(r.erro);
    });
  }

  return (
    <div className="flex flex-col gap-4 text-sm">
      <dl className="grid grid-cols-[6rem_1fr] gap-x-3 gap-y-1">
        <dt className="text-suave">Cliente</dt>
        <dd className="font-medium">
          {agendamento.cliente.nome}
          {agendamento.cliente.telefone && (
            <span className="block text-xs font-normal text-suave">
              {agendamento.cliente.telefone}
              {whatsapp && (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="ml-2 text-sucesso underline"
                >
                  WhatsApp
                </a>
              )}
              {whatsapp && ['AGENDADO', 'CONFIRMADO'].includes(agendamento.status) && (
                <a
                  href={`${whatsapp}?text=${encodeURIComponent(textoLembrete)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="ml-2 text-sucesso underline"
                >
                  Lembrar pelo WhatsApp
                </a>
              )}
            </span>
          )}
        </dd>
        <dt className="text-suave">Serviço</dt>
        <dd>{agendamento.servico.nome}</dd>
        <dt className="text-suave">Profissional</dt>
        <dd>{profissional?.nome ?? '—'}</dd>
        <dt className="text-suave">Quando</dt>
        <dd>
          {dataPorExtenso(dataLocal(agendamento.inicio, fusoHorario))},{' '}
          {horaLocal(agendamento.inicio, fusoHorario)}–{horaLocal(agendamento.fim, fusoHorario)}
        </dd>
        <dt className="text-suave">Valor</dt>
        <dd>{formatarPreco(agendamento.precoCentavos)}</dd>
        <dt className="text-suave">Status</dt>
        <dd>
          {ROTULO_STATUS[agendamento.status]}
          {agendamento.origem === 'APP_CLIENTE' && (
            <span className="ml-2 text-xs text-suave">(agendado pelo app)</span>
          )}
        </dd>
        {agendamento.sinal && (
          <>
            <dt className="text-suave">Sinal</dt>
            <dd>
              {formatarPreco(agendamento.sinal.centavos)} ·{' '}
              <span
                className={
                  agendamento.sinal.status === 'PENDENTE' ||
                  agendamento.sinal.status === 'A_DEVOLVER'
                    ? 'font-medium text-alerta'
                    : undefined
                }
              >
                {ROTULO_STATUS_SINAL[agendamento.sinal.status]}
              </span>
              {agendamento.sinal.expiraEm && (
                <span className="block text-xs text-suave">
                  Se não for confirmado até {horaLocal(agendamento.sinal.expiraEm, fusoHorario)}, o
                  horário é cancelado.
                </span>
              )}
            </dd>
          </>
        )}
        {agendamento.observacoes && (
          <>
            <dt className="text-suave">Observações</dt>
            <dd>{agendamento.observacoes}</dd>
          </>
        )}
      </dl>

      {agendamento.sinal?.status === 'PENDENTE' && (
        <div className="flex flex-col gap-1 rounded-lg bg-alerta-suave p-3">
          <p className="text-xs">
            Confira no banco se o Pix de {formatarPreco(agendamento.sinal.centavos)} chegou.
          </p>
          <button
            type="button"
            disabled={pendente}
            onClick={() => sinal('confirmar')}
            className={`${classeBotaoPrimario} self-start`}
          >
            Confirmar sinal
          </button>
        </div>
      )}
      {agendamento.sinal?.status === 'A_DEVOLVER' && (
        <div className="flex flex-col gap-1 rounded-lg bg-alerta-suave p-3">
          <p className="text-xs">
            O cliente cancelou com o sinal pago. Devolva {formatarPreco(agendamento.sinal.centavos)}{' '}
            pelo banco e registre aqui.
          </p>
          <button
            type="button"
            disabled={pendente}
            onClick={() => sinal('devolvido')}
            className={`${classeBotaoSecundario} self-start`}
          >
            Sinal devolvido
          </button>
        </div>
      )}

      {podeAbrirComanda && (
        <button
          type="button"
          disabled={pendente}
          onClick={abrirComanda}
          className={`${classeBotaoPrimario} self-start`}
        >
          Abrir comanda
        </button>
      )}

      {acoes.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {acoes.map((a) => (
            <button
              key={a.status}
              type="button"
              disabled={pendente}
              onClick={() => mudarStatus(a.status)}
              className={
                a.status === 'CANCELADO' || a.status === 'FALTOU'
                  ? `${classeBotaoSecundario} text-perigo`
                  : a.status === 'CONCLUIDO'
                    ? classeBotaoPrimario
                    : classeBotaoSecundario
              }
            >
              {a.rotulo}
            </button>
          ))}
          <button
            type="button"
            disabled={pendente}
            onClick={() => setRemarcando((v) => !v)}
            className={classeBotaoSecundario}
          >
            Remarcar
          </button>
        </div>
      )}

      {remarcando && (
        <form action={remarcar} className="flex flex-col gap-3 rounded-lg border border-borda p-3">
          <div className="grid grid-cols-2 gap-2">
            <input
              name="data"
              type="date"
              required
              defaultValue={dataLocal(agendamento.inicio, fusoHorario)}
              aria-label="Nova data"
              className={classeInput}
            />
            <input
              name="hora"
              type="time"
              required
              step={300}
              defaultValue={horaLocal(agendamento.inicio, fusoHorario)}
              aria-label="Novo horário"
              className={classeInput}
            />
          </div>
          <select
            name="profissionalId"
            defaultValue={agendamento.profissionalId}
            aria-label="Profissional"
            className={classeInput}
          >
            {profissionais.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="encaixe" />
            Encaixe (permite fora da jornada ou em folga)
          </label>
          <button type="submit" disabled={pendente} className={`${classeBotaoPrimario} self-start`}>
            {pendente ? 'Salvando…' : 'Confirmar remarcação'}
          </button>
        </form>
      )}

      {erro && (
        <p role="alert" className="text-perigo">
          {erro}
        </p>
      )}
    </div>
  );
}
