import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Put, Query } from '@nestjs/common';
import {
  fiscalProfissionalSchema,
  fiscalSalaoSchema,
  type FiscalProfissionalInput,
  type FiscalSalaoInput,
} from '@salonflow/shared';
import { z } from 'zod';
import { ZodValidationPipe } from '../../shared/http/zod-validation.pipe.js';
import { RotaDoSalao } from '../../shared/tenant/rota-do-salao.decorator.js';
import { FiscalService } from './fiscal.service.js';

const anoSchema = z.coerce.number().int().min(2020).max(2100).optional();

/** Cadastro fiscal e teto anual (MEI e nanoempreendedor). Só o dono: tem CPF da equipe. */
@RotaDoSalao('DONO')
@Controller('fiscal')
export class FiscalController {
  constructor(private readonly service: FiscalService) {}

  @Get()
  painel(@Query('ano', new ZodValidationPipe(anoSchema)) ano?: number) {
    return this.service.painel(ano);
  }

  @Put('salao')
  @HttpCode(204)
  salvarSalao(@Body(new ZodValidationPipe(fiscalSalaoSchema)) dados: FiscalSalaoInput) {
    return this.service.salvarSalao(dados);
  }

  @Put('profissionais/:id')
  @HttpCode(204)
  salvarProfissional(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(fiscalProfissionalSchema)) dados: FiscalProfissionalInput,
  ) {
    return this.service.salvarProfissional(id, dados);
  }
}
