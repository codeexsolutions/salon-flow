import type { PacoteDoCliente } from '@salonflow/shared';
import { dataPorExtenso } from '@/lib/data-hora';

const data = (iso: string) => dataPorExtenso(iso.slice(0, 10));

/** Pacotes comprados pelo cliente, com o saldo de cada serviço e a validade. */
export function ListaPacotes({
  pacotes,
  vazio = 'Nenhum pacote comprado.',
  salao,
}: {
  pacotes: (PacoteDoCliente & { salao?: { nome: string } })[];
  vazio?: string;
  /** Mostra o nome do salão (app do cliente, que reúne vários salões). */
  salao?: boolean;
}) {
  if (pacotes.length === 0) return <p className="text-sm text-suave">{vazio}</p>;
  return (
    <ul className="flex flex-col gap-3 text-sm">
      {pacotes.map((p) => {
        const encerrado = p.vencido || p.esgotado;
        return (
          <li
            key={p.id}
            className={`rounded-xl border border-borda p-3 ${encerrado ? 'opacity-60' : ''}`}
          >
            <p className="font-medium">
              {p.nome}
              {salao && p.salao && (
                <span className="font-normal text-suave"> · {p.salao.nome}</span>
              )}
            </p>
            <ul className="mt-1">
              {p.itens.map((i) => (
                <li key={i.servicoId} className="flex justify-between gap-2">
                  <span>{i.servico}</span>
                  <span className={i.restantes > 0 ? 'font-medium' : 'text-suave'}>
                    {i.restantes} de {i.quantidade}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-suave">
              {p.esgotado
                ? 'Todas as sessões usadas'
                : p.vencido
                  ? `Venceu em ${data(p.validoAte)}`
                  : `Válido até ${data(p.validoAte)}`}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
