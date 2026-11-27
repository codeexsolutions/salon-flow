'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  adicionarItemComandaSchema,
  atualizarComandaSchema,
  atualizarItemComandaSchema,
  dataAtendimentoComandaSchema,
  fecharComandaSchema,
  reabrirComandaSchema,
  type ComandaDetalhe,
} from '@salonflow/shared';
import { falha, falhaDeValidacao, sucesso, type Resultado } from '@/lib/api/resultado';
import { apiSalao } from '@/lib/api/salao';

const atualizar = (id: string) => {
  revalidatePath(`/admin/comandas/${id}`);
  revalidatePath('/admin/comandas');
};

/** Abre uma comanda vazia e vai para ela. */
export async function novaComanda() {
  const comanda = await apiSalao<ComandaDetalhe>('/comandas', { method: 'POST', body: {} });
  redirect(`/admin/comandas/${comanda.id}`);
}

/** Abre a comanda já com o serviço do agendamento (botão na agenda). */
export async function abrirComandaDoAgendamento(agendamentoId: string): Promise<Resultado<string>> {
  try {
    const comanda = await apiSalao<ComandaDetalhe>('/comandas', {
      method: 'POST',
      body: { agendamentoIds: [agendamentoId] },
    });
    revalidatePath('/admin/comandas');
    return sucesso(comanda.id);
  } catch (erro) {
    return falha(erro);
  }
}

export async function adicionarItem(id: string, entrada: unknown): Promise<Resultado> {
  const validacao = adicionarItemComandaSchema.safeParse(entrada);
  if (!validacao.success) return falhaDeValidacao(validacao.error);
  try {
    await apiSalao(`/comandas/${id}/itens`, { method: 'POST', body: validacao.data });
  } catch (erro) {
    return falha(erro);
  }
  atualizar(id);
  return sucesso(undefined);
}

/** Corrige valor e/ou profissional de um item (comanda aberta). */
export async function atualizarItem(
  id: string,
  itemId: string,
  entrada: unknown,
): Promise<Resultado> {
  const validacao = atualizarItemComandaSchema.safeParse(entrada);
  if (!validacao.success) return falhaDeValidacao(validacao.error);
  try {
    await apiSalao(`/comandas/${id}/itens/${itemId}`, { method: 'PATCH', body: validacao.data });
  } catch (erro) {
    return falha(erro);
  }
  atualizar(id);
  return sucesso(undefined);
}

/** Usa uma sessão do pacote do cliente no serviço (null = cobra normalmente). */
export async function usarPacoteNoItem(
  id: string,
  itemId: string,
  pacoteClienteId: string | null,
): Promise<Resultado> {
  try {
    await apiSalao(`/comandas/${id}/itens/${itemId}/pacote`, {
      method: 'PATCH',
      body: { pacoteClienteId },
    });
  } catch (erro) {
    return falha(erro);
  }
  atualizar(id);
  return sucesso(undefined);
}

export async function removerItem(id: string, itemId: string): Promise<Resultado> {
  try {
    await apiSalao(`/comandas/${id}/itens/${itemId}`, { method: 'DELETE' });
  } catch (erro) {
    return falha(erro);
  }
  atualizar(id);
  return sucesso(undefined);
}

export async function salvarComanda(id: string, entrada: unknown): Promise<Resultado> {
  const validacao = atualizarComandaSchema.safeParse(entrada);
  if (!validacao.success) return falhaDeValidacao(validacao.error);
  try {
    await apiSalao(`/comandas/${id}`, { method: 'PATCH', body: validacao.data });
  } catch (erro) {
    return falha(erro);
  }
  atualizar(id);
  return sucesso(undefined);
}

export async function fecharComanda(id: string, entrada: unknown): Promise<Resultado> {
  const validacao = fecharComandaSchema.safeParse(entrada);
  if (!validacao.success) return falhaDeValidacao(validacao.error);
  try {
    await apiSalao(`/comandas/${id}/fechar`, { method: 'POST', body: validacao.data });
  } catch (erro) {
    return falha(erro);
  }
  atualizar(id);
  revalidatePath('/admin/agenda');
  revalidatePath('/admin/caixa', 'layout');
  return sucesso(undefined);
}

export async function cancelarComanda(id: string): Promise<Resultado> {
  try {
    await apiSalao(`/comandas/${id}/cancelar`, { method: 'POST' });
  } catch (erro) {
    return falha(erro);
  }
  atualizar(id);
  return sucesso(undefined);
}

/** Lançamento atrasado: dia em que o atendimento aconteceu (só o dono). */
export async function definirDataAtendimento(id: string, entrada: unknown): Promise<Resultado> {
  const validacao = dataAtendimentoComandaSchema.safeParse(entrada);
  if (!validacao.success) return falhaDeValidacao(validacao.error);
  try {
    await apiSalao(`/comandas/${id}/data-atendimento`, { method: 'PATCH', body: validacao.data });
  } catch (erro) {
    return falha(erro);
  }
  atualizar(id);
  return sucesso(undefined);
}

/** Reabre comanda fechada para correção (só o dono). */
export async function reabrirComanda(id: string, entrada: unknown): Promise<Resultado> {
  const validacao = reabrirComandaSchema.safeParse(entrada);
  if (!validacao.success) return falhaDeValidacao(validacao.error);
  try {
    await apiSalao(`/comandas/${id}/reabrir`, { method: 'POST', body: validacao.data });
  } catch (erro) {
    return falha(erro);
  }
  atualizar(id);
  revalidatePath('/admin/caixa', 'layout');
  revalidatePath('/admin/comissoes', 'layout');
  return sucesso(undefined);
}
