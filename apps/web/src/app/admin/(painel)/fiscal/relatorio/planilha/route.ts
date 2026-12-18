import { mesSchema, planilhaDoContador, type RelatorioContador } from '@salonflow/shared';
import { apiSalao } from '@/lib/api/salao';
import { ApiError } from '@/lib/api/client';

/** Baixa o fechamento do mês em CSV (a API confere que é o dono). */
export async function GET(requisicao: Request) {
  const mes = mesSchema.safeParse(new URL(requisicao.url).searchParams.get('mes'));
  if (!mes.success) return new Response('Mês inválido.', { status: 400 });
  try {
    const relatorio = await apiSalao<RelatorioContador>(`/contabilidade?mes=${mes.data}`);
    return new Response(planilhaDoContador(relatorio), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="contador-${mes.data}.csv"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (erro) {
    if (erro instanceof ApiError) {
      return new Response(erro.message, { status: erro.erro.statusCode });
    }
    throw erro;
  }
}
