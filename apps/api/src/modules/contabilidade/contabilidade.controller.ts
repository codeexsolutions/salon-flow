import { Controller, Get, Query } from '@nestjs/common';
import { mesSchema } from '@salonflow/shared';
import { ZodValidationPipe } from '../../shared/http/zod-validation.pipe.js';
import { RotaDoSalao } from '../../shared/tenant/rota-do-salao.decorator.js';
import { ContabilidadeService } from './contabilidade.service.js';

/** Fechamento do mês para o contador. Só o dono: tem CPF da equipe. */
@RotaDoSalao('DONO')
@Controller('contabilidade')
export class ContabilidadeController {
  constructor(private readonly service: ContabilidadeService) {}

  /** GET /contabilidade?mes=AAAA-MM */
  @Get()
  relatorio(@Query('mes', new ZodValidationPipe(mesSchema)) mes: string) {
    return this.service.relatorio(mes);
  }
}
