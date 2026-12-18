import Link from 'next/link';
import { ChevronLeft, ChevronRight, FileSpreadsheet } from 'lucide-react';
import { mesPorExtenso, mesSchema, type RelatorioContador } from '@salonflow/shared';
import { DocumentoContador } from '@/components/fiscal/documento-contador';
import { BotaoImprimir } from '@/components/ui/botao-imprimir';
import { CabecalhoPagina } from '@/components/ui/cabecalho-pagina';
import { classeBotaoPrimario, classeBotaoSecundario } from '@/components/ui/campo';
import { apiSalao } from '@/lib/api/salao';
import { obterContextoAdmin } from '@/lib/auth/contexto';
import { hojeNoFuso, somarMeses } from '@/lib/data-hora';

export const metadata = { title: 'Relatório para o contador' };

const caminho = (mes: string) => `/admin/fiscal/relatorio?mes=${mes}`;

export default async function RelatorioContadorPage({
  searchParams,
}: PageProps<'/admin/fiscal/relatorio'>) {
  const { salao } = await obterContextoAdmin();
  if (salao.papel !== 'DONO') {
    return <p className="text-sm text-suave">Apenas o dono do salão acessa os dados fiscais.</p>;
  }
  const mesAtual = hojeNoFuso(salao.fusoHorario).slice(0, 7);
  const pedido = mesSchema.safeParse((await searchParams).mes);
  // Sem escolha, abre o último mês fechado.
  const mes = pedido.success && pedido.data <= mesAtual ? pedido.data : somarMeses(mesAtual, -1);
  const relatorio = await apiSalao<RelatorioContador>(`/contabilidade?mes=${mes}`);

  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <CabecalhoPagina
        titulo="Relatório para o contador"
        subtitulo="Confira, salve em PDF ou baixe a planilha e envie."
        voltar={{ href: '/admin/fiscal', rotulo: 'Fiscal' }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <nav aria-label="Mês" className="flex items-center gap-2">
          <Link
            href={caminho(somarMeses(mes, -1))}
            aria-label="Mês anterior"
            className={classeBotaoSecundario}
          >
            <ChevronLeft className="size-4" aria-hidden />
          </Link>
          <span className="min-w-36 text-center font-medium">{mesPorExtenso(mes)}</span>
          {mes < mesAtual && (
            <Link
              href={caminho(somarMeses(mes, 1))}
              aria-label="Próximo mês"
              className={classeBotaoSecundario}
            >
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          )}
        </nav>
        <div className="flex flex-wrap gap-2">
          <a href={`/admin/fiscal/relatorio/planilha?mes=${mes}`} className={classeBotaoPrimario}>
            <FileSpreadsheet className="size-4" aria-hidden /> Baixar planilha
          </a>
          <BotaoImprimir rotulo="Imprimir / salvar PDF" />
        </div>
      </div>

      {mes === mesAtual && (
        <p className="rounded-xl bg-alerta-suave px-4 py-3 text-sm text-alerta">
          O mês ainda não terminou: os valores vão mudar.
        </p>
      )}

      <DocumentoContador relatorio={relatorio} />
    </div>
  );
}
