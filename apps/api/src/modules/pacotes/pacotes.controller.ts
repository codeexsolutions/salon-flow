import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { pacoteSchema, type PacoteInput } from '@salonflow/shared';
import { UsuarioAtual } from '../../shared/auth/decorators.js';
import type { UsuarioAutenticado } from '../../shared/auth/usuario-autenticado.js';
import { ZodValidationPipe } from '../../shared/http/zod-validation.pipe.js';
import {
  ExigePermissao,
  RotaDoSalao,
  SomentePapeis,
} from '../../shared/tenant/rota-do-salao.decorator.js';
import { PacotesService } from './pacotes.service.js';

/** Cadastro de pacotes: a equipe vê (para vender); só o dono cria e altera. */
@RotaDoSalao('DONO', 'RECEPCAO')
@Controller('pacotes')
export class PacotesController {
  constructor(private readonly service: PacotesService) {}

  @Get()
  listar() {
    return this.service.listar();
  }

  @SomentePapeis('DONO')
  @Post()
  criar(@Body(new ZodValidationPipe(pacoteSchema)) dados: PacoteInput) {
    return this.service.criar(dados);
  }

  @SomentePapeis('DONO')
  @Put(':id')
  atualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(pacoteSchema)) dados: PacoteInput,
  ) {
    return this.service.atualizar(id, dados);
  }
}

/** Pacotes comprados pelo cliente (ficha do cliente e comanda). */
@RotaDoSalao()
@ExigePermissao('COMANDAS', 'CLIENTES')
@Controller('clientes/:clienteId/pacotes')
export class PacotesDoClienteController {
  constructor(private readonly service: PacotesService) {}

  @Get()
  listar(@Param('clienteId', ParseUUIDPipe) clienteId: string) {
    return this.service.doCliente(clienteId);
  }
}

/** "Meus pacotes" no app do cliente (todos os salões). */
@Controller('me/pacotes')
export class MeusPacotesController {
  constructor(private readonly service: PacotesService) {}

  @Get()
  listar(@UsuarioAtual() usuario: UsuarioAutenticado) {
    return this.service.meusPacotes(usuario.id);
  }
}
