import { Injectable } from '@nestjs/common';
import type { RelatorioContador } from '@salonflow/shared';
import { ContratosService } from '../contratos/contratos.service.js';
import { FaturamentoService } from '../faturamento/faturamento.service.js';
import { FiscalService } from '../fiscal/fiscal.service.js';
import { SaloesService } from '../saloes/saloes.service.js';
import { contratoValeuNoPeriodo, diasDoMes } from './domain/mes.js';

/** Junta faturamento, cadastro fiscal e contratos no fechamento do mês para o contador. */
@Injectable()
export class ContabilidadeService {
  constructor(
    private readonly faturamento: FaturamentoService,
    private readonly fiscal: FiscalService,
    private readonly contratos: ContratosService,
    private readonly saloes: SaloesService,
  ) {}

  async relatorio(mes: string): Promise<RelatorioContador> {
    const periodo = diasDoMes(mes);
    const [faturamento, cadastro, contratos, salao] = await Promise.all([
      this.faturamento.relatorio(periodo.de, periodo.ate),
      this.fiscal.cadastro(),
      this.contratos.historico(),
      this.saloes.atual(),
    ]);
    const comContrato = new Set(
      contratos.filter((c) => contratoValeuNoPeriodo(c, periodo)).map((c) => c.profissionalId),
    );
    const { totais } = faturamento;

    return {
      mes,
      salao: { ...cadastro.salao, nome: salao.nome },
      totais,
      parteSalaoCentavos: totais.cobradoCentavos - totais.comissoesCentavos,
      porTipo: faturamento.porTipo,
      porForma: faturamento.porForma,
      profissionais: faturamento.porProfissional.map((p) => {
        const fiscal = cadastro.profissionais.get(p.profissionalId);
        return {
          ...p,
          regime: fiscal?.regime ?? null,
          documento: fiscal?.documento ?? null,
          temContrato: comContrato.has(p.profissionalId),
        };
      }),
      movimentos: faturamento.movimentos,
    };
  }
}
