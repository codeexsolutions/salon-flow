import { Injectable } from '@nestjs/common';
import {
  CONFIG_SINAL_PADRAO,
  type ConfigSinal,
  type ConfigSinalInput,
  type SinalEmAberto,
} from '@salonflow/shared';
import { ConflitoError } from '../../shared/errors/domain.error.js';
import { ContextoSalao } from '../../shared/tenant/contexto-salao.js';
import { paraSinal } from './agenda.mapper.js';
import { AgendamentosRepository } from './agendamentos.repository.js';
import { exigeSinal, valorDoSinal } from './domain/sinal.js';

/** Sinal por Pix: configuração do salão e as ações da equipe (confirmar, devolver). */
@Injectable()
export class SinalService {
  constructor(
    private readonly repository: AgendamentosRepository,
    private readonly contexto: ContextoSalao,
  ) {}

  async config(): Promise<ConfigSinal> {
    const salva = await this.repository.configSinal(this.contexto.salaoId);
    if (!salva) return CONFIG_SINAL_PADRAO;
    const { salaoId: _s, atualizadoEm: _a, ...config } = salva;
    return config;
  }

  async salvarConfig(dados: ConfigSinalInput): Promise<ConfigSinal> {
    await this.repository.salvarConfigSinal(this.contexto.salaoId, dados);
    return this.config();
  }

  /** Sinal do novo agendamento feito pelo app (null = não precisa). */
  async paraNovoAgendamento(dados: {
    clienteId: string;
    clienteDispensado: boolean;
    servicoExigeSinal: boolean;
    precoCentavos: number;
    agora: Date;
  }) {
    const config = await this.config();
    if (!config.ativo) return null;
    const faltas =
      config.clientes === 'QUEM_FALTOU'
        ? await this.repository.contarFaltas(this.contexto.salaoId, dados.clienteId)
        : 0;
    const precisa = exigeSinal({
      config,
      servicoExigeSinal: dados.servicoExigeSinal,
      clienteDispensado: dados.clienteDispensado,
      faltas,
    });
    const centavos = precisa ? valorDoSinal(config, dados.precoCentavos) : 0;
    if (centavos <= 0) return null;
    return {
      sinalCentavos: centavos,
      sinalStatus: 'PENDENTE' as const,
      sinalExpiraEm: new Date(dados.agora.getTime() + config.prazoMinutos * 60_000),
    };
  }

  /**
   * Para o catálogo público: o sinal que QUALQUER cliente paga em cada serviço.
   * "Só quem faltou" não aparece no catálogo (o cliente vê ao agendar).
   */
  async sinalDoCatalogo() {
    const config = await this.config();
    return (s: { precoCentavos: number; exigeSinal: boolean }) => {
      if (config.clientes !== 'TODOS') return null;
      const precisa = exigeSinal({
        config,
        servicoExigeSinal: s.exigeSinal,
        clienteDispensado: false,
        faltas: 0,
      });
      return precisa ? valorDoSinal(config, s.precoCentavos) || null : null;
    };
  }

  async confirmar(id: string, usuarioId: string) {
    if (!(await this.repository.confirmarSinal(this.contexto.salaoId, id, usuarioId))) {
      throw new ConflitoError(
        'SINAL_NAO_PENDENTE',
        'Este horário não tem sinal aguardando pagamento (ele pode ter vencido e sido cancelado).',
      );
    }
  }

  async marcarDevolvido(id: string) {
    if (!(await this.repository.marcarSinalDevolvido(this.contexto.salaoId, id))) {
      throw new ConflitoError('SINAL_NAO_A_DEVOLVER', 'Este horário não tem sinal a devolver.');
    }
  }

  async emAberto(): Promise<SinalEmAberto[]> {
    const lista = await this.repository.sinaisEmAberto(this.contexto.salaoId);
    return lista.map((a) => ({
      agendamentoId: a.id,
      inicio: a.inicio.toISOString(),
      cliente: a.cliente,
      servico: a.servico.nome,
      profissional: a.profissional.nome,
      sinal: paraSinal(a)!,
    }));
  }

  sinalPago(agendamentoIds: string[]) {
    return this.repository.sinalPago(this.contexto.salaoId, agendamentoIds);
  }
}
