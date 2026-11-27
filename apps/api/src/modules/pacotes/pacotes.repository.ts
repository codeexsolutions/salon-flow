import { Injectable } from '@nestjs/common';
import type { PacoteInput } from '@salonflow/shared';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../shared/database/prisma.service.js';

const comItens = {
  itens: {
    include: { servico: { select: { nome: true, precoCentavos: true } } },
    orderBy: { servico: { nome: 'asc' as const } },
  },
} satisfies Prisma.PacoteInclude;

/** Uso só conta em comanda aberta ou fechada (cancelada devolve a sessão). */
const usosValidos = {
  where: { comanda: { status: { in: ['ABERTA' as const, 'FECHADA' as const] } } },
  select: { id: true, servicoId: true },
};

const pacoteDoCliente = {
  itens: { include: { servico: { select: { nome: true } } } },
  usos: usosValidos,
} satisfies Prisma.PacoteClienteInclude;

/** Todas as consultas filtram por salaoId (isolamento entre salões). */
@Injectable()
export class PacotesRepository {
  constructor(private readonly prisma: PrismaService) {}

  listar(salaoId: string) {
    return this.prisma.pacote.findMany({
      where: { salaoId },
      include: comItens,
      orderBy: [{ ativo: 'desc' }, { nome: 'asc' }],
    });
  }

  buscar(salaoId: string, id: string) {
    return this.prisma.pacote.findFirst({ where: { id, salaoId }, include: comItens });
  }

  /** Quantos dos serviços informados são deste salão. */
  contarServicos(salaoId: string, ids: string[]) {
    return this.prisma.servico.count({ where: { salaoId, id: { in: ids } } });
  }

  criar(salaoId: string, { itens, ...dados }: PacoteInput) {
    return this.prisma.pacote.create({
      data: {
        ...dados,
        salaoId,
        itens: { create: itens.map((i) => ({ ...i, salaoId })) },
      },
      include: comItens,
    });
  }

  /** Substitui os dados e a lista de serviços (vendas já feitas guardam a própria cópia). */
  atualizar(salaoId: string, id: string, { itens, ...dados }: PacoteInput) {
    return this.prisma.$transaction(async (tx) => {
      await tx.pacote.update({ where: { id, salaoId }, data: dados });
      await tx.pacoteItem.deleteMany({ where: { pacoteId: id, salaoId } });
      await tx.pacoteItem.createMany({
        data: itens.map((i) => ({ ...i, pacoteId: id, salaoId })),
      });
      return tx.pacote.findFirstOrThrow({ where: { id, salaoId }, include: comItens });
    });
  }

  // ---- Pacotes dos clientes ----

  doCliente(salaoId: string, clienteId: string) {
    return this.prisma.pacoteCliente.findMany({
      where: { salaoId, clienteId },
      include: pacoteDoCliente,
      orderBy: { compradoEm: 'desc' },
    });
  }

  buscarDoCliente(salaoId: string, id: string) {
    return this.prisma.pacoteCliente.findFirst({
      where: { id, salaoId },
      include: pacoteDoCliente,
    });
  }

  /** "Meus pacotes": pelo usuário (conta do app), em todos os salões. */
  doUsuario(usuarioId: string) {
    return this.prisma.pacoteCliente.findMany({
      where: { cliente: { usuarioId } },
      include: { ...pacoteDoCliente, salao: { select: { nome: true, slug: true } } },
      orderBy: { compradoEm: 'desc' },
      take: 50,
    });
  }

  /** Itens de venda de pacote de uma comanda que ainda não viraram pacote do cliente. */
  vendasPendentes(salaoId: string, comandaId: string) {
    return this.prisma.comandaItem.findMany({
      where: { salaoId, comandaId, tipo: 'PACOTE', pacoteVendido: { is: null } },
      include: { pacote: { include: comItens } },
    });
  }

  registrarVenda(dados: {
    salaoId: string;
    clienteId: string;
    pacoteId: string;
    comandaItemId: string;
    nome: string;
    precoCentavos: number;
    compradoEm: Date;
    validoAte: Date;
    itens: { servicoId: string; quantidade: number; valorSessaoCentavos: number }[];
  }) {
    const { itens, ...pacote } = dados;
    return this.prisma.pacoteCliente.create({
      data: {
        ...pacote,
        itens: { create: itens.map((i) => ({ ...i, salaoId: dados.salaoId })) },
      },
    });
  }

  /** Pacotes vendidos nesta comanda, com os usos já feitos. */
  vendidosNaComanda(salaoId: string, comandaId: string) {
    return this.prisma.pacoteCliente.findMany({
      where: { salaoId, comandaItem: { comandaId } },
      select: { id: true, nome: true, usos: usosValidos },
    });
  }

  /**
   * Apaga pacotes vendidos (comanda da venda reaberta). Só sobram usos em comandas
   * canceladas, que não contam no saldo: são desligados antes de apagar.
   */
  excluirVendidos(salaoId: string, ids: string[]) {
    return this.prisma.$transaction([
      this.prisma.comandaItem.updateMany({
        where: { salaoId, pacoteClienteId: { in: ids }, comanda: { status: 'CANCELADA' } },
        data: { pacoteClienteId: null, valorPacoteCentavos: null },
      }),
      this.prisma.pacoteCliente.deleteMany({ where: { salaoId, id: { in: ids } } }),
    ]);
  }
}
