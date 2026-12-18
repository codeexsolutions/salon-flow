import { Injectable } from '@nestjs/common';
import type { FiscalProfissionalInput, FiscalSalaoInput, PainelFiscal } from '@salonflow/shared';
import { limitesDoDia, utcParaLocal } from '../../shared/domain/data-hora.js';
import { ContextoSalao } from '../../shared/tenant/contexto-salao.js';
import { ProfissionaisService } from '../profissionais/profissionais.service.js';
import { termometroDoTeto } from './domain/teto.js';
import { paraFiscalProfissional, paraFiscalSalao } from './fiscal.mapper.js';
import { FiscalRepository } from './fiscal.repository.js';

@Injectable()
export class FiscalService {
  constructor(
    private readonly repository: FiscalRepository,
    private readonly profissionais: ProfissionaisService,
    private readonly contexto: ContextoSalao,
  ) {}

  /** Cadastro fiscal e quanto do teto anual já foi usado (ano corrente, se não informado). */
  async painel(anoPedido?: number): Promise<PainelFiscal> {
    const { salaoId, fusoHorario } = this.contexto;
    const ano = anoPedido ?? Number(utcParaLocal(new Date(), fusoHorario).slice(0, 4));
    const inicio = limitesDoDia(`${ano}-01-01`, fusoHorario).inicio;
    const fim = limitesDoDia(`${ano + 1}-01-01`, fusoHorario).inicio;

    const [dadosSalao, dados, equipe, cobrado, comissoes] = await Promise.all([
      this.repository.doSalao(salaoId),
      this.repository.dosProfissionais(salaoId),
      this.profissionais.listar(true),
      this.repository.cobrado(salaoId, inicio, fim),
      this.repository.comissoes(salaoId, inicio, fim),
    ]);
    const salao = paraFiscalSalao(dadosSalao);
    const porProfissional = new Map(dados.map((d) => [d.profissionalId, d]));

    return {
      ano,
      salao: {
        ...salao,
        recebidoCentavos: cobrado,
        termometro: termometroDoTeto(salao.regime, ano, salao.inicioAtividadeEm, cobrado),
      },
      profissionais: equipe
        // Quem saiu só aparece se trabalhou no ano.
        .filter((p) => p.ativo || comissoes.has(p.id))
        .map((p) => {
          const fiscal = paraFiscalProfissional(porProfissional.get(p.id));
          const recebido = comissoes.get(p.id) ?? 0;
          return {
            profissionalId: p.id,
            nome: p.nome,
            ativo: p.ativo,
            ...fiscal,
            recebidoCentavos: recebido,
            termometro: termometroDoTeto(fiscal.regime, ano, fiscal.inicioAtividadeEm, recebido),
          };
        }),
    };
  }

  async salvarSalao(dados: FiscalSalaoInput) {
    await this.repository.salvarSalao(this.contexto.salaoId, dados);
  }

  async salvarProfissional(profissionalId: string, dados: FiscalProfissionalInput) {
    await this.profissionais.buscar(profissionalId);
    await this.repository.salvarProfissional(this.contexto.salaoId, profissionalId, dados);
  }

  /** Cadastro do salão e, por id, dos profissionais. */
  async cadastro() {
    const { salaoId } = this.contexto;
    const [salao, dados] = await Promise.all([
      this.repository.doSalao(salaoId),
      this.repository.dosProfissionais(salaoId),
    ]);
    return {
      salao: paraFiscalSalao(salao),
      profissionais: new Map(dados.map((d) => [d.profissionalId, paraFiscalProfissional(d)])),
    };
  }

  /** Usado para preencher um contrato novo. */
  async paraContrato(profissionalId: string) {
    const { salaoId } = this.contexto;
    const [salao, profissional] = await Promise.all([
      this.repository.doSalao(salaoId),
      this.repository.doProfissional(salaoId, profissionalId),
    ]);
    return {
      salao: paraFiscalSalao(salao),
      profissional: paraFiscalProfissional(profissional),
    };
  }
}
