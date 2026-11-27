import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { configSinalSchema, type ConfigSinalInput } from '@salonflow/shared';
import { UsuarioAtual } from '../../shared/auth/decorators.js';
import type { UsuarioAutenticado } from '../../shared/auth/usuario-autenticado.js';
import { ZodValidationPipe } from '../../shared/http/zod-validation.pipe.js';
import { ExigePermissao, RotaDoSalao } from '../../shared/tenant/rota-do-salao.decorator.js';
import { SinalService } from './sinal.service.js';

/** Configuração do sinal (só o dono, como as demais configurações). */
@RotaDoSalao('DONO')
@Controller('sinal/config')
export class ConfigSinalController {
  constructor(private readonly service: SinalService) {}

  @Get()
  obter() {
    return this.service.config();
  }

  @Put()
  salvar(@Body(new ZodValidationPipe(configSinalSchema)) dados: ConfigSinalInput) {
    return this.service.salvarConfig(dados);
  }
}

/** Sinais que pedem ação: aguardando confirmação ou a devolver (tela Início). */
@RotaDoSalao()
@ExigePermissao('AGENDA')
@Controller('sinais')
export class SinaisController {
  constructor(private readonly service: SinalService) {}

  @Get('em-aberto')
  emAberto() {
    return this.service.emAberto();
  }
}

/** A equipe confirma o Pix recebido e registra a devolução. */
@RotaDoSalao()
@ExigePermissao('AGENDA')
@Controller('agendamentos/:id/sinal')
export class SinalAgendamentoController {
  constructor(private readonly service: SinalService) {}

  @HttpCode(204)
  @Post('confirmar')
  async confirmar(
    @UsuarioAtual() usuario: UsuarioAutenticado,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.service.confirmar(id, usuario.id);
  }

  @HttpCode(204)
  @Post('devolvido')
  async devolvido(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.marcarDevolvido(id);
  }
}
