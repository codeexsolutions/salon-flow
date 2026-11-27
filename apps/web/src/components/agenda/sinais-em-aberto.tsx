'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Wallet } from 'lucide-react';
import { formatarPreco, type SinalEmAberto } from '@salonflow/shared';
import { acaoSinal } from '@/app/admin/(painel)/agenda/actions';
import { classeBotaoPrimario, classeBotaoSecundario } from '@/components/ui/campo';
import { Secao } from '@/components/ui/secao';
import { dataLocal, dataPorExtenso, horaLocal } from '@/lib/data-hora';

/** Tela Início: sinais por Pix aguardando confirmação e os que precisam ser devolvidos. */
export function SinaisEmAberto({ sinais, fuso }: { sinais: SinalEmAberto[]; fuso: string }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  function agir(id: string, acao: 'confirmar' | 'devolvido') {
    setErro(null);
    iniciar(async () => {
      const r = await acaoSinal(id, acao);
      if (r.ok) router.refresh();
      else setErro(r.erro);
    });
  }

  return (
    <Secao
      titulo="Sinais por Pix"
      descricao="Confira no banco e confirme. Sem confirmação no prazo, o horário é cancelado sozinho."
    >
      <ul className="flex flex-col divide-y divide-borda text-sm">
        {sinais.map((s) => (
          <li key={s.agendamentoId} className="flex flex-wrap items-center gap-3 py-2">
            <Wallet className="size-4 shrink-0 text-alerta" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="font-medium">{s.cliente.nome}</span> ·{' '}
              {formatarPreco(s.sinal.centavos)}
              <span className="block text-xs text-suave">
                {s.servico} com {s.profissional} · {dataPorExtenso(dataLocal(s.inicio, fuso))},{' '}
                {horaLocal(s.inicio, fuso)}
                {s.sinal.status === 'PENDENTE' && s.sinal.expiraEm
                  ? ` · pagar até ${horaLocal(s.sinal.expiraEm, fuso)}`
                  : ' · cancelado: devolver o sinal'}
              </span>
            </span>
            {s.sinal.status === 'PENDENTE' ? (
              <button
                type="button"
                disabled={pendente}
                onClick={() => agir(s.agendamentoId, 'confirmar')}
                className={classeBotaoPrimario}
              >
                Confirmar sinal
              </button>
            ) : (
              <button
                type="button"
                disabled={pendente}
                onClick={() => agir(s.agendamentoId, 'devolvido')}
                className={classeBotaoSecundario}
              >
                Sinal devolvido
              </button>
            )}
          </li>
        ))}
      </ul>
      {erro && (
        <p role="alert" className="text-sm text-perigo">
          {erro}
        </p>
      )}
    </Secao>
  );
}
