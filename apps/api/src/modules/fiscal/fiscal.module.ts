import { Module } from '@nestjs/common';
import { ProfissionaisModule } from '../profissionais/profissionais.module.js';
import { FiscalController } from './fiscal.controller.js';
import { FiscalRepository } from './fiscal.repository.js';
import { FiscalService } from './fiscal.service.js';

@Module({
  imports: [ProfissionaisModule],
  controllers: [FiscalController],
  providers: [FiscalService, FiscalRepository],
  exports: [FiscalService],
})
export class FiscalModule {}
