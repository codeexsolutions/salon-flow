import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.js';
import { AgendamentosRepository } from './agendamentos.repository.js';

const MINUTO = 60_000;

/**
 * A cada minuto, cancela os horários cujo sinal venceu sem pagamento, para o
 * horário voltar a ficar livre. Só em produção (o ambiente local usa o mesmo
 * banco). Independe do push estar configurado.
 */
@Injectable()
export class ExpiradorDeSinais implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(ExpiradorDeSinais.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly repository: AgendamentosRepository,
    private readonly config: ConfigService<Env, true>,
  ) {}

  onApplicationBootstrap() {
    if (this.config.get('NODE_ENV', { infer: true }) !== 'production') return;
    this.timer = setInterval(() => void this.executar(), MINUTO);
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async executar(agora = new Date()) {
    try {
      const total = await this.repository.expirarSinais(agora);
      if (total > 0) this.logger.log(`${total} horário(s) liberado(s) por sinal vencido`);
    } catch (erro) {
      this.logger.error('Falha ao expirar sinais', erro as Error);
    }
  }
}
