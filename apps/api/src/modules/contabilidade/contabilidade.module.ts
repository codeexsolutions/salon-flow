import { Module } from '@nestjs/common';
import { ContratosModule } from '../contratos/contratos.module.js';
import { FaturamentoModule } from '../faturamento/faturamento.module.js';
import { FiscalModule } from '../fiscal/fiscal.module.js';
import { SaloesModule } from '../saloes/saloes.module.js';
import { ContabilidadeController } from './contabilidade.controller.js';
import { ContabilidadeService } from './contabilidade.service.js';

@Module({
  imports: [FaturamentoModule, FiscalModule, ContratosModule, SaloesModule],
  controllers: [ContabilidadeController],
  providers: [ContabilidadeService],
})
export class ContabilidadeModule {}
