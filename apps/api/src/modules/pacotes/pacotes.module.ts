import { Module } from '@nestjs/common';
import {
  MeusPacotesController,
  PacotesController,
  PacotesDoClienteController,
} from './pacotes.controller.js';
import { PacotesRepository } from './pacotes.repository.js';
import { PacotesService } from './pacotes.service.js';

@Module({
  controllers: [PacotesController, PacotesDoClienteController, MeusPacotesController],
  providers: [PacotesService, PacotesRepository],
  exports: [PacotesService],
})
export class PacotesModule {}
