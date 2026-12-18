'use server';

import { revalidatePath } from 'next/cache';
import { fiscalProfissionalSchema, fiscalSalaoSchema } from '@salonflow/shared';
import { falha, falhaDeValidacao, sucesso, type Resultado } from '@/lib/api/resultado';
import { apiSalao } from '@/lib/api/salao';

export async function salvarFiscalSalao(entrada: unknown): Promise<Resultado> {
  const validacao = fiscalSalaoSchema.safeParse(entrada);
  if (!validacao.success) return falhaDeValidacao(validacao.error);
  try {
    await apiSalao('/fiscal/salao', { method: 'PUT', body: validacao.data });
    revalidatePath('/admin/fiscal');
    return sucesso(undefined);
  } catch (erro) {
    return falha(erro);
  }
}

export async function salvarFiscalProfissional(id: string, entrada: unknown): Promise<Resultado> {
  const validacao = fiscalProfissionalSchema.safeParse(entrada);
  if (!validacao.success) return falhaDeValidacao(validacao.error);
  try {
    await apiSalao(`/fiscal/profissionais/${id}`, { method: 'PUT', body: validacao.data });
    revalidatePath('/admin/fiscal');
    return sucesso(undefined);
  } catch (erro) {
    return falha(erro);
  }
}
