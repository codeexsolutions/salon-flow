import { Module } from '@nestjs/common';
import { ClientesModule } from '../clientes/clientes.module.js';
import { ProfissionaisModule } from '../profissionais/profissionais.module.js';
import { ServicosModule } from '../servicos/servicos.module.js';
import {
  AgendaController,
  AgendamentosController,
  AgendaPublicaController,
  MeusAgendamentosController,
  ProAgendaController,
} from './agenda.controller.js';
import { AgendaService } from './agenda.service.js';
import { AgendamentosRepository } from './agendamentos.repository.js';
import { ExpiradorDeSinais } from './expirador-sinais.service.js';
import {
  ConfigSinalController,
  SinaisController,
  SinalAgendamentoController,
} from './sinal.controller.js';
import { SinalService } from './sinal.service.js';

@Module({
  imports: [ClientesModule, ProfissionaisModule, ServicosModule],
  controllers: [
    AgendaController,
    AgendamentosController,
    AgendaPublicaController,
    MeusAgendamentosController,
    ProAgendaController,
    ConfigSinalController,
    SinalAgendamentoController,
    SinaisController,
  ],
  providers: [AgendaService, SinalService, AgendamentosRepository, ExpiradorDeSinais],
  exports: [AgendaService, SinalService],
})
export class AgendaModule {}
