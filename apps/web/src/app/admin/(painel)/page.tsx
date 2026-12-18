import Link from 'next/link';
import {
  CalendarDays,
  CalendarPlus,
  FileSignature,
  HandCoins,
  Landmark,
  Package,
  Receipt,
  Wallet,
} from 'lucide-react';
import {
  formatarPreco,
  type AgendaDia,
  type CaixaDetalhe,
  type ComandaResumo,
  type ExtratoComissoes,
  type PainelFiscal,
  type ProdutoResumo,
  type SinalEmAberto,
  type SituacaoContrato,
  type VinculoSalao,
} from '@salonflow/shared';
import { Indicador } from '@/components/ui/indicador';
import { classeBotaoPrimario, classeBotaoSecundario } from '@/components/ui/campo';
import { EstadoVazio } from '@/components/ui/estado-vazio';
import { Secao } from '@/components/ui/secao';
import { SinaisEmAberto } from '@/components/agenda/sinais-em-aberto';
import { ROTULO_STATUS } from '@/lib/agenda';
import { apiSalao } from '@/lib/api/salao';
import { obterContextoAdmin, pode } from '@/lib/auth/contexto';
import { dataPorExtenso, hojeNoFuso, horaLocal } from '@/lib/data-hora';
import { novaComanda } from './comandas/actions';

/** Reúne os dados do resumo do dia (chamadas em paralelo à API). */
async function carregarResumo(salao: VinculoSalao) {
  const hoje = hojeNoFuso(salao.fusoHorario);
  // Só busca o que o dono liberou para a pessoa.
  const ver = {
    agenda: pode(salao, 'AGENDA'),
    comandas: pode(salao, 'COMANDAS'),
    caixa: pode(salao, 'CAIXA'),
    estoque: pode(salao, 'ESTOQUE'),
    comissoes: pode(salao, 'COMISSOES'),
    faturamento: pode(salao, 'FATURAMENTO'),
  };
  const [agenda, comandas, caixaAtual, produtos, extrato, contratos, sinais, fiscal] =
    await Promise.all([
      ver.agenda
        ? apiSalao<AgendaDia>(`/agenda?data=${hoje}`)
        : Promise.resolve<AgendaDia>({
            data: hoje,
            fusoHorario: salao.fusoHorario,
            profissionais: [],
            agendamentos: [],
            bloqueios: [],
          }),
      ver.comandas ? apiSalao<ComandaResumo[]>(`/comandas?data=${hoje}`) : Promise.resolve([]),
      ver.caixa
        ? apiSalao<{ caixa: CaixaDetalhe | null }>('/caixa/atual')
        : Promise.resolve({ caixa: null }),
      ver.estoque ? apiSalao<ProdutoResumo[]>('/produtos') : Promise.resolve([]),
      ver.comissoes
        ? apiSalao<ExtratoComissoes>(`/comissoes/extrato?de=${hoje.slice(0, 8)}01&ate=${hoje}`)
        : Promise.resolve(null),
      // Dono: profissionais sem contrato de parceria ativo.
      salao.papel === 'DONO'
        ? apiSalao<SituacaoContrato[]>('/contratos/situacao').catch(() => [] as SituacaoContrato[])
        : Promise.resolve([] as SituacaoContrato[]),
      // Sinais por Pix para confirmar ou devolver.
      ver.agenda
        ? apiSalao<SinalEmAberto[]>('/sinais/em-aberto').catch(() => [] as SinalEmAberto[])
        : Promise.resolve([] as SinalEmAberto[]),
      // Dono: quem está perto do teto anual (MEI ou nanoempreendedor).
      salao.papel === 'DONO'
        ? apiSalao<PainelFiscal>('/fiscal').catch(() => null)
        : Promise.resolve(null),
    ]);
  const { caixa } = caixaAtual;

  const agora = Date.now();
  const atendimentos = agenda.agendamentos.filter((a) => a.status !== 'CANCELADO');
  const proximos = atendimentos
    .filter(
      (a) =>
        new Date(a.fim).getTime() >= agora &&
        (a.status === 'AGENDADO' || a.status === 'CONFIRMADO'),
    )
    .slice(0, 6);
  const fechadas = comandas.filter((c) => c.status === 'FECHADA');

  return {
    hoje,
    ver,
    atendimentos,
    proximos,
    concluidos: atendimentos.filter((a) => a.status === 'CONCLUIDO').length,
    profissionais: new Map(agenda.profissionais.map((p) => [p.id, p])),
    abertas: comandas.filter((c) => c.status === 'ABERTA').length,
    faturado: fechadas.reduce((s, c) => s + c.totalCentavos, 0),
    quantidadeFechadas: fechadas.length,
    caixa,
    sinais,
    estoqueBaixo: produtos.filter((p) => p.estoqueBaixo),
    semContrato: contratos.filter((c) => c.contrato?.status !== 'ATIVO').length,
    pertoDoTeto: fiscal
      ? [{ ...fiscal.salao, nome: 'Salão' }, ...fiscal.profissionais]
          .filter((f) => f.termometro && f.termometro.situacao !== 'OK')
          .map((f) => f.nome)
      : [],
    pendenteComissoes: extrato?.profissionais.reduce((s, p) => s + p.pendenteCentavos, 0) ?? null,
  };
}

export default async function PainelInicioPage() {
  const { perfil, salao } = await obterContextoAdmin();
  const r = await carregarResumo(salao);
  const fuso = salao.fusoHorario;
  const primeiroNome = perfil.nome?.split(' ')[0];

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-suave">{dataPorExtenso(r.hoje)}</p>
          <h1 className="text-3xl">Olá{primeiroNome && `, ${primeiroNome}`}!</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {r.ver.agenda && (
            <Link href="/admin/agenda" className={classeBotaoPrimario}>
              <CalendarPlus className="size-4" aria-hidden /> Agendar
            </Link>
          )}
          {r.ver.comandas && (
            <form action={novaComanda}>
              <button type="submit" className={classeBotaoSecundario}>
                <Receipt className="size-4" aria-hidden /> Nova comanda
              </button>
            </form>
          )}
        </div>
      </header>

      {r.semContrato > 0 && (
        <Link
          href="/admin/contratos"
          className="flex items-center gap-3 rounded-2xl border border-perigo/30 bg-perigo-suave px-4 py-3 text-sm hover:border-perigo/60"
        >
          <FileSignature className="size-5 shrink-0 text-perigo" aria-hidden />
          <span className="flex-1">
            <strong>{r.semContrato} profissional(is) sem contrato de parceria ativo.</strong> Sem
            contrato formalizado, a relação pode ser reconhecida como vínculo de emprego.
          </span>
          <span className="shrink-0 font-medium text-perigo">Ver contratos</span>
        </Link>
      )}

      {r.pertoDoTeto.length > 0 && (
        <Link
          href="/admin/fiscal"
          className="flex items-center gap-3 rounded-2xl border border-alerta/30 bg-alerta-suave px-4 py-3 text-sm hover:border-alerta/60"
        >
          <Landmark className="size-5 shrink-0 text-alerta" aria-hidden />
          <span className="flex-1">
            <strong>Teto anual perto do limite ou ultrapassado:</strong> {r.pertoDoTeto.join(', ')}.
          </span>
          <span className="shrink-0 font-medium text-alerta">Ver fiscal</span>
        </Link>
      )}

      {r.sinais.length > 0 && <SinaisEmAberto sinais={r.sinais} fuso={fuso} />}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Resumo do dia">
        {r.ver.agenda && (
          <Indicador
            rotulo="Atendimentos hoje"
            valor={r.atendimentos.length}
            detalhe={`${r.concluidos} concluído(s) · ${r.proximos.length} a seguir`}
            icone={CalendarDays}
            href="/admin/agenda"
          />
        )}
        {r.ver.comandas && (
          <Indicador
            rotulo="Faturado hoje"
            valor={formatarPreco(r.faturado)}
            detalhe={`${r.quantidadeFechadas} comanda(s) fechada(s) · ${r.abertas} aberta(s)`}
            icone={Receipt}
            href={r.ver.faturamento ? '/admin/faturamento' : '/admin/comandas'}
            destaque={r.abertas > 0}
          />
        )}
        {r.ver.caixa && (
          <Indicador
            rotulo="Caixa"
            valor={r.caixa ? 'Aberto' : 'Fechado'}
            detalhe={
              r.caixa
                ? `${formatarPreco(r.caixa.esperadoDinheiroCentavos)} em dinheiro na gaveta`
                : 'Abra o caixa para começar o dia'
            }
            icone={Wallet}
            href="/admin/caixa"
            destaque={!r.caixa}
          />
        )}
        {r.pendenteComissoes !== null ? (
          <Indicador
            rotulo="Comissões a pagar (mês)"
            valor={formatarPreco(r.pendenteComissoes)}
            detalhe="Pendentes de repasse"
            icone={HandCoins}
            href="/admin/comissoes"
          />
        ) : (
          r.ver.estoque && (
            <Indicador
              rotulo="Estoque baixo"
              valor={r.estoqueBaixo.length}
              detalhe="produto(s) no mínimo"
              icone={Package}
              href="/admin/estoque"
              destaque={r.estoqueBaixo.length > 0}
            />
          )
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        {r.ver.agenda && (
          <Secao
            titulo="Próximos atendimentos"
            acoes={
              <Link href="/admin/agenda" className="text-sm text-primaria">
                Ver agenda
              </Link>
            }
          >
            {r.proximos.length === 0 ? (
              <EstadoVazio icone={CalendarDays} titulo="Nenhum atendimento a seguir hoje" />
            ) : (
              <ul className="flex flex-col divide-y divide-borda">
                {r.proximos.map((a) => {
                  const profissional = r.profissionais.get(a.profissionalId);
                  return (
                    <li key={a.id} className="flex items-center gap-3 py-3 text-sm">
                      <span className="w-14 shrink-0 font-display text-lg">
                        {horaLocal(a.inicio, fuso)}
                      </span>
                      <span
                        className="h-9 w-1 shrink-0 rounded-full"
                        style={{ backgroundColor: profissional?.corAgenda }}
                        aria-hidden
                      />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate font-medium">{a.cliente.nome}</span>
                        <span className="truncate text-xs text-suave">
                          {a.servico.nome} · {profissional?.nome}
                        </span>
                      </span>
                      <span className="rounded-full bg-nude px-2.5 py-0.5 text-xs">
                        {ROTULO_STATUS[a.status]}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Secao>
        )}

        {r.ver.estoque && (
          <Secao
            titulo="Estoque baixo"
            acoes={
              <Link href="/admin/estoque" className="text-sm text-primaria">
                Ver estoque
              </Link>
            }
          >
            {r.estoqueBaixo.length === 0 ? (
              <p className="text-sm text-suave">Tudo em ordem por aqui.</p>
            ) : (
              <ul className="flex flex-col gap-2 text-sm">
                {r.estoqueBaixo.slice(0, 6).map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/admin/estoque/${p.id}`}
                      className="flex justify-between gap-2 hover:text-primaria"
                    >
                      <span className="truncate">{p.nome}</span>
                      <span className="shrink-0 text-alerta">
                        {p.estoqueAtual.toLocaleString('pt-BR')} {p.unidade.toLowerCase()}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Secao>
        )}
      </div>
    </div>
  );
}
