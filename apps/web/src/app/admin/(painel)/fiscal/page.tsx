import Link from 'next/link';
import { FileSpreadsheet, Users } from 'lucide-react';
import { formatarPreco, type PainelFiscal } from '@salonflow/shared';
import { FormFiscalProfissional } from '@/components/fiscal/form-fiscal-profissional';
import { FormFiscalSalao } from '@/components/fiscal/form-fiscal-salao';
import { Termometro } from '@/components/fiscal/termometro';
import { CabecalhoPagina } from '@/components/ui/cabecalho-pagina';
import { classeBotaoSecundario } from '@/components/ui/campo';
import { EstadoVazio } from '@/components/ui/estado-vazio';
import { Secao } from '@/components/ui/secao';
import { apiSalao } from '@/lib/api/salao';
import { obterContextoAdmin } from '@/lib/auth/contexto';
import { hojeNoFuso } from '@/lib/data-hora';

export const metadata = { title: 'Fiscal' };

export default async function FiscalPage({ searchParams }: PageProps<'/admin/fiscal'>) {
  const { salao } = await obterContextoAdmin();
  if (salao.papel !== 'DONO') {
    return <p className="text-sm text-suave">Apenas o dono do salão acessa os dados fiscais.</p>;
  }
  const anoAtual = Number(hojeNoFuso(salao.fusoHorario).slice(0, 4));
  const anoAnterior = (await searchParams).ano === String(anoAtual - 1);
  const painel = await apiSalao<PainelFiscal>(
    `/fiscal?ano=${anoAnterior ? anoAtual - 1 : anoAtual}`,
  );

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <CabecalhoPagina
        titulo="Fiscal"
        subtitulo={`Dados do salão e da equipe, e o teto anual de ${painel.ano}.`}
        acoes={
          <Link
            href={anoAnterior ? '/admin/fiscal' : `/admin/fiscal?ano=${anoAtual - 1}`}
            className={classeBotaoSecundario}
          >
            Ver {anoAnterior ? anoAtual : anoAtual - 1}
          </Link>
        }
      />

      <Link
        href="/admin/fiscal/relatorio"
        className="flex items-center gap-3 rounded-2xl border border-borda bg-superficie px-4 py-3 text-sm hover:border-primaria/40"
      >
        <FileSpreadsheet className="size-5 shrink-0 text-primaria" aria-hidden />
        <span className="flex-1">
          <strong>Relatório para o contador</strong>
          <span className="block text-suave">Fechamento do mês em PDF ou planilha.</span>
        </span>
        <span className="shrink-0 font-medium text-primaria">Abrir</span>
      </Link>

      <p className="rounded-xl border border-borda bg-nude px-4 py-3 text-sm">
        O cálculo usa só as comandas fechadas no SalonFlow. O que for recebido fora daqui, ou em
        outro salão, também conta para o teto. Confirme os valores com seu contador.
      </p>

      <Secao titulo="Salão" descricao="Usado para preencher os contratos de parceria.">
        {painel.salao.termometro ? (
          <Termometro
            termometro={painel.salao.termometro}
            recebidoCentavos={painel.salao.recebidoCentavos}
            observacao="Total cobrado dos clientes, sem descontar a parte dos profissionais."
          />
        ) : (
          <p className="text-sm text-suave">
            Cobrado dos clientes em {painel.ano}:{' '}
            <strong className="text-foreground">
              {formatarPreco(painel.salao.recebidoCentavos)}
            </strong>
          </p>
        )}
        <FormFiscalSalao inicial={painel.salao} />
      </Secao>

      <Secao
        titulo="Profissionais"
        descricao={`Situação fiscal e quanto cada um ganhou de comissão em ${painel.ano}, pago ou a pagar.`}
      >
        {painel.profissionais.length === 0 ? (
          <EstadoVazio icone={Users} titulo="Nenhum profissional ativo" />
        ) : (
          <ul className="flex flex-col divide-y divide-borda">
            {painel.profissionais.map((p) => (
              <li key={p.profissionalId} className="py-4 first:pt-0 last:pb-0">
                <FormFiscalProfissional profissional={p} />
              </li>
            ))}
          </ul>
        )}
      </Secao>

      <Secao titulo="Entenda as situações">
        <dl className="flex flex-col gap-3 text-sm">
          <div>
            <dt className="font-medium">Autônomo (nanoempreendedor)</dt>
            <dd className="text-suave">
              Trabalha com o CPF. O teto é metade do teto do MEI: R$ 55 mil em 2027.
            </dd>
          </div>
          <div>
            <dt className="font-medium">MEI</dt>
            <dd className="text-suave">
              Tem CNPJ. O teto é de R$ 81 mil em 2026 e de R$ 110 mil em 2027. No ano em que abriu,
              o teto é proporcional aos meses.
            </dd>
          </div>
          <div>
            <dt className="font-medium">Autônomo com CNPJ técnico</dt>
            <dd className="text-suave">
              Inscrição que começa a ser exigida em 2027 de parte dos autônomos que pagam os
              impostos novos (IBS e CBS). Não transforma a pessoa em empresa.
            </dd>
          </div>
        </dl>
        <p className="text-sm">
          <strong>Salão no Simples:</strong> a parte do profissional-parceiro só fica fora da
          receita do salão se ele tiver CNPJ. Pergunte ao contador sobre quem trabalha só com o CPF.
        </p>
      </Secao>
    </div>
  );
}
