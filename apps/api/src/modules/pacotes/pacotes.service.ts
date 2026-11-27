import { Injectable } from '@nestjs/common';
import type { MeuPacote, PacoteDoCliente, PacoteDto, PacoteInput } from '@salonflow/shared';
import { Prisma } from '../../generated/prisma/client.js';
import {
  ConflitoError,
  NaoEncontradoError,
  RegraDeNegocioError,
} from '../../shared/errors/domain.error.js';
import { ContextoSalao } from '../../shared/tenant/contexto-salao.js';
import { MENSAGEM_RECUSA_USO, recusaDeUso, validoAte, valoresDasSessoes } from './domain/pacote.js';
import { PacotesRepository } from './pacotes.repository.js';

type PacoteComItens = NonNullable<Awaited<ReturnType<PacotesRepository['buscar']>>>;
type PacoteClienteComUsos = NonNullable<Awaited<ReturnType<PacotesRepository['buscarDoCliente']>>>;

function paraPacoteDto(p: PacoteComItens): PacoteDto {
  return {
    id: p.id,
    nome: p.nome,
    descricao: p.descricao,
    precoCentavos: p.precoCentavos,
    validadeDias: p.validadeDias,
    ativo: p.ativo,
    itens: p.itens.map((i) => ({
      servicoId: i.servicoId,
      servico: i.servico.nome,
      quantidade: i.quantidade,
    })),
    valorAvulsoCentavos: p.itens.reduce((s, i) => s + i.servico.precoCentavos * i.quantidade, 0),
  };
}

function paraPacoteDoCliente(p: PacoteClienteComUsos, agora = new Date()): PacoteDoCliente {
  const itens = p.itens.map((i) => {
    const usadas = p.usos.filter((u) => u.servicoId === i.servicoId).length;
    return {
      servicoId: i.servicoId,
      servico: i.servico.nome,
      quantidade: i.quantidade,
      usadas,
      restantes: Math.max(0, i.quantidade - usadas),
    };
  });
  return {
    id: p.id,
    nome: p.nome,
    compradoEm: p.compradoEm.toISOString(),
    validoAte: p.validoAte.toISOString(),
    vencido: p.validoAte.getTime() < agora.getTime(),
    esgotado: itens.every((i) => i.restantes === 0),
    itens,
  };
}

@Injectable()
export class PacotesService {
  constructor(
    private readonly repository: PacotesRepository,
    private readonly contexto: ContextoSalao,
  ) {}

  async listar(): Promise<PacoteDto[]> {
    return (await this.repository.listar(this.contexto.salaoId)).map(paraPacoteDto);
  }

  async criar(dados: PacoteInput): Promise<PacoteDto> {
    await this.validarServicos(dados);
    try {
      return paraPacoteDto(await this.repository.criar(this.contexto.salaoId, dados));
    } catch (erro) {
      throw this.traduzir(erro);
    }
  }

  async atualizar(id: string, dados: PacoteInput): Promise<PacoteDto> {
    await this.buscar(id);
    await this.validarServicos(dados);
    try {
      return paraPacoteDto(await this.repository.atualizar(this.contexto.salaoId, id, dados));
    } catch (erro) {
      throw this.traduzir(erro);
    }
  }

  /** Pacote ativo, para vender na comanda. */
  async paraVenda(id: string) {
    const pacote = await this.buscar(id);
    if (!pacote.ativo) {
      throw new RegraDeNegocioError('PACOTE_INATIVO', 'Este pacote não está mais à venda.');
    }
    return pacote;
  }

  async doCliente(clienteId: string): Promise<PacoteDoCliente[]> {
    const lista = await this.repository.doCliente(this.contexto.salaoId, clienteId);
    return lista.map((p) => paraPacoteDoCliente(p));
  }

  async meusPacotes(usuarioId: string): Promise<MeuPacote[]> {
    const lista = await this.repository.doUsuario(usuarioId);
    return lista.map((p) => ({ ...paraPacoteDoCliente(p), salao: p.salao }));
  }

  /**
   * Confere se o cliente pode usar uma sessão do pacote neste serviço e devolve o
   * valor da sessão (base da comissão). `ignorarItemId`: o próprio item da comanda.
   */
  async sessaoParaUso(dados: {
    pacoteClienteId: string;
    clienteId: string;
    servicoId: string;
    ignorarItemId?: string;
  }) {
    const pacote = await this.repository.buscarDoCliente(
      this.contexto.salaoId,
      dados.pacoteClienteId,
    );
    if (!pacote || pacote.clienteId !== dados.clienteId) throw new NaoEncontradoError('Pacote');
    const item = pacote.itens.find((i) => i.servicoId === dados.servicoId);
    const usadas = pacote.usos.filter(
      (u) => u.servicoId === dados.servicoId && u.id !== dados.ignorarItemId,
    ).length;
    const recusa = recusaDeUso(pacote, item && { quantidade: item.quantidade, usadas }, new Date());
    if (recusa) throw new RegraDeNegocioError(`PACOTE_${recusa}`, MENSAGEM_RECUSA_USO[recusa]);
    return { valorSessaoCentavos: item!.valorSessaoCentavos };
  }

  /**
   * Ao fechar a comanda: confere que nenhum pacote ficou com mais usos que sessões
   * (ex.: o mesmo pacote usado em duas comandas abertas).
   */
  async conferirUsos(itens: { pacoteClienteId: string | null; servicoId: string | null }[]) {
    const ids = [...new Set(itens.map((i) => i.pacoteClienteId).filter((x): x is string => !!x))];
    for (const id of ids) {
      const pacote = await this.repository.buscarDoCliente(this.contexto.salaoId, id);
      if (!pacote) throw new NaoEncontradoError('Pacote');
      for (const item of pacote.itens) {
        const usadas = pacote.usos.filter((u) => u.servicoId === item.servicoId).length;
        if (usadas > item.quantidade) {
          throw new RegraDeNegocioError(
            'PACOTE_SEM_SALDO',
            `O pacote "${pacote.nome}" não tem sessões suficientes de ${item.servico.nome}.`,
          );
        }
      }
    }
  }

  /** Depois de fechar: cada pacote vendido vira pacote do cliente, com a validade contando agora. */
  async registrarVendas(comandaId: string, clienteId: string | null, compradoEm: Date) {
    const vendas = await this.repository.vendasPendentes(this.contexto.salaoId, comandaId);
    if (vendas.length === 0) return;
    if (!clienteId) {
      throw new RegraDeNegocioError(
        'PACOTE_SEM_CLIENTE',
        'Escolha o cliente da comanda para vender um pacote.',
      );
    }
    for (const venda of vendas) {
      const pacote = venda.pacote!;
      const valores = valoresDasSessoes(
        venda.valorCentavos,
        pacote.itens.map((i) => ({
          servicoId: i.servicoId,
          quantidade: i.quantidade,
          precoAvulsoCentavos: i.servico.precoCentavos,
        })),
      );
      await this.repository.registrarVenda({
        salaoId: this.contexto.salaoId,
        clienteId,
        pacoteId: pacote.id,
        comandaItemId: venda.id,
        nome: pacote.nome,
        precoCentavos: venda.valorCentavos,
        compradoEm,
        validoAte: validoAte(compradoEm, pacote.validadeDias),
        itens: pacote.itens.map((i) => ({
          servicoId: i.servicoId,
          quantidade: i.quantidade,
          valorSessaoCentavos: valores.get(i.servicoId) ?? 0,
        })),
      });
    }
  }

  /** Antes de reabrir a comanda: pacote vendido nela e já usado impede a correção. */
  async conferirReabertura(comandaId: string) {
    const vendidos = await this.repository.vendidosNaComanda(this.contexto.salaoId, comandaId);
    const usado = vendidos.find((p) => p.usos.length > 0);
    if (usado) {
      throw new RegraDeNegocioError(
        'PACOTE_JA_USADO',
        `O pacote "${usado.nome}" vendido nesta comanda já foi usado. Desfaça os usos antes de reabrir.`,
      );
    }
    return vendidos.map((p) => p.id);
  }

  /** Comanda reaberta: a venda volta a ser provisória (o pacote é criado de novo ao fechar). */
  async desfazerVendas(ids: string[]) {
    if (ids.length > 0) await this.repository.excluirVendidos(this.contexto.salaoId, ids);
  }

  private async buscar(id: string) {
    const pacote = await this.repository.buscar(this.contexto.salaoId, id);
    if (!pacote) throw new NaoEncontradoError('Pacote');
    return pacote;
  }

  private async validarServicos(dados: PacoteInput) {
    const ids = dados.itens.map((i) => i.servicoId);
    if ((await this.repository.contarServicos(this.contexto.salaoId, ids)) !== ids.length) {
      throw new NaoEncontradoError('Serviço');
    }
  }

  private traduzir(erro: unknown) {
    if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === 'P2002') {
      return new ConflitoError('NOME_EM_USO', 'Já existe um pacote com este nome.');
    }
    return erro;
  }
}
