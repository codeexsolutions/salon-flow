import { Injectable } from '@nestjs/common';
import type { FiscalProfissionalInput, FiscalSalaoInput } from '@salonflow/shared';
import { PrismaService } from '../../shared/database/prisma.service.js';

const paraData = (d: string | null) => (d ? new Date(`${d}T00:00:00Z`) : null);

/** Todas as consultas filtram por salaoId (isolamento entre salões). */
@Injectable()
export class FiscalRepository {
  constructor(private readonly prisma: PrismaService) {}

  doSalao(salaoId: string) {
    return this.prisma.dadosFiscaisSalao.findUnique({ where: { salaoId } });
  }

  doProfissional(salaoId: string, profissionalId: string) {
    return this.prisma.dadosFiscaisProfissional.findFirst({ where: { profissionalId, salaoId } });
  }

  dosProfissionais(salaoId: string) {
    return this.prisma.dadosFiscaisProfissional.findMany({ where: { salaoId } });
  }

  async salvarSalao(salaoId: string, dados: FiscalSalaoInput) {
    const valores = { ...dados, inicioAtividadeEm: paraData(dados.inicioAtividadeEm) };
    await this.prisma.dadosFiscaisSalao.upsert({
      where: { salaoId },
      create: { salaoId, ...valores },
      update: valores,
    });
  }

  /** Quem chama confere antes que o profissional é do salão. */
  async salvarProfissional(
    salaoId: string,
    profissionalId: string,
    dados: FiscalProfissionalInput,
  ) {
    const valores = { ...dados, inicioAtividadeEm: paraData(dados.inicioAtividadeEm) };
    await this.prisma.dadosFiscaisProfissional.upsert({
      where: { profissionalId, salaoId },
      create: { profissionalId, salaoId, ...valores },
      update: valores,
    });
  }

  /** Total cobrado nas comandas fechadas em [inicio, fim). */
  async cobrado(salaoId: string, inicio: Date, fim: Date): Promise<number> {
    const { _sum } = await this.prisma.comanda.aggregate({
      where: { salaoId, status: 'FECHADA', fechadaEm: { gte: inicio, lt: fim } },
      _sum: { totalCentavos: true },
    });
    return _sum.totalCentavos ?? 0;
  }

  /** Comissões por profissional nas comandas fechadas em [inicio, fim). */
  async comissoes(salaoId: string, inicio: Date, fim: Date): Promise<Map<string, number>> {
    const grupos = await this.prisma.comandaItem.groupBy({
      by: ['profissionalId'],
      where: {
        salaoId,
        profissionalId: { not: null },
        comanda: { status: 'FECHADA', fechadaEm: { gte: inicio, lt: fim } },
      },
      _sum: { comissaoCentavos: true },
    });
    return new Map(grupos.map((g) => [g.profissionalId!, g._sum.comissaoCentavos ?? 0]));
  }
}
