'use server';

import { revalidatePath } from 'next/cache';
import { pacoteSchema, type PacoteDto } from '@salonflow/shared';
import { falha, falhaDeValidacao, sucesso, type Resultado } from '@/lib/api/resultado';
import { apiSalao } from '@/lib/api/salao';

/** Cria (id null) ou altera um pacote de serviços (só o dono — a API confere). */
export async function salvarPacote(
  id: string | null,
  entrada: unknown,
): Promise<Resultado<PacoteDto>> {
  const validacao = pacoteSchema.safeParse(entrada);
  if (!validacao.success) return falhaDeValidacao(validacao.error);
  try {
    const pacote = await apiSalao<PacoteDto>(id ? `/pacotes/${id}` : '/pacotes', {
      method: id ? 'PUT' : 'POST',
      body: validacao.data,
    });
    revalidatePath('/admin/servicos/pacotes');
    return sucesso(pacote);
  } catch (erro) {
    return falha(erro);
  }
}
