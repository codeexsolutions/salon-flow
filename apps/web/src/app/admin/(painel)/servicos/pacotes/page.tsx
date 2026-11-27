import type { PacoteDto, ServicoResumo } from '@salonflow/shared';
import { GestaoPacotes } from '@/components/servicos/gestao-pacotes';
import { CabecalhoPagina } from '@/components/ui/cabecalho-pagina';
import { apiSalao } from '@/lib/api/salao';
import { obterContextoAdmin } from '@/lib/auth/contexto';

export const metadata = { title: 'Pacotes' };

export default async function PacotesPage() {
  const [{ salao }, pacotes, servicos] = await Promise.all([
    obterContextoAdmin(),
    apiSalao<PacoteDto[]>('/pacotes'),
    apiSalao<ServicoResumo[]>('/servicos'),
  ]);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <CabecalhoPagina
        voltar={{ href: '/admin/servicos', rotulo: 'Serviços' }}
        titulo="Pacotes"
        subtitulo="Sessões pré-pagas com preço especial. O cliente compra na comanda e usa ao longo do tempo."
      />
      <GestaoPacotes
        pacotes={pacotes}
        servicos={servicos.filter((s) => s.ativo)}
        podeEditar={salao.papel === 'DONO'}
      />
    </div>
  );
}
