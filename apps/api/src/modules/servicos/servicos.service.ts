import { Injectable } from '@nestjs/common';
import type {
  AtualizarServicoInput,
  CriarServicoInput,
  DefinirProfissionaisServicoInput,
  ServicoOnline,
} from '@salonflow/shared';
import {
  ConflitoError,
  NaoEncontradoError,
  RegraDeNegocioError,
} from '../../shared/errors/domain.error.js';
import { ContextoSalao } from '../../shared/tenant/contexto-salao.js';
import { ProfissionaisService } from '../profissionais/profissionais.service.js';
import { quemFazOServico } from './domain/quem-faz.js';
import { valoresDoProfissional } from './domain/valores.js';
import { ServicosRepository } from './servicos.repository.js';

@Injectable()
export class ServicosService {
  constructor(
    private readonly repository: ServicosRepository,
    private readonly profissionais: ProfissionaisService,
    private readonly contexto: ContextoSalao,
  ) {}

  listar(incluirInativos: boolean) {
    return this.repository.listar(this.contexto.salaoId, incluirInativos);
  }

  async buscar(id: string) {
    const servico = await this.repository.buscar(this.contexto.salaoId, id);
    if (!servico) throw new NaoEncontradoError('Serviço');
    return servico;
  }

  async criar(dados: CriarServicoInput) {
    const salaoId = this.contexto.salaoId;
    if (await this.repository.nomeEmUso(salaoId, dados.nome)) throw this.nomeDuplicado();
    return this.repository.criar(salaoId, dados);
  }

  async atualizar(id: string, dados: AtualizarServicoInput) {
    const salaoId = this.contexto.salaoId;
    await this.buscar(id);
    if (dados.nome && (await this.repository.nomeEmUso(salaoId, dados.nome, id))) {
      throw this.nomeDuplicado();
    }
    return this.repository.atualizar(salaoId, id, dados);
  }

  async definirProfissionais(id: string, dados: DefinirProfissionaisServicoInput) {
    await this.buscar(id);

    const ids = dados.profissionais.map((p) => p.profissionalId);
    const validos = await this.profissionais.contarAtivos(ids);
    if (validos !== ids.length) {
      throw new RegraDeNegocioError(
        'PROFISSIONAL_INVALIDO',
        'Há profissionais na lista que não existem neste salão ou estão desativados.',
      );
    }
    return this.repository.substituirProfissionais(this.contexto.salaoId, id, dados);
  }

  /**
   * Para a agenda: quem pode fazer o serviço e com que preço/duração.
   * Com `profissionalId`, exige que esse profissional faça o serviço.
   */
  async opcoesDeAgendamento(servicoId: string, profissionalId?: string, somenteOnline = false) {
    const servico = await this.repository.paraAgendamento(
      this.contexto.salaoId,
      servicoId,
      profissionalId,
      somenteOnline,
    );
    if (!servico) throw new NaoEncontradoError('Serviço');
    const quemFaz = quemFazOServico(
      servico._count.profissionais,
      servico.profissionais.map(paraVinculo),
      servico._count.profissionais === 0
        ? await this.repository.profissionaisAtivos(this.contexto.salaoId, profissionalId)
        : [],
    );
    if (profissionalId && quemFaz.length === 0) {
      throw new RegraDeNegocioError(
        'PROFISSIONAL_NAO_FAZ_SERVICO',
        'Este profissional não faz o serviço escolhido.',
      );
    }

    return {
      servico: { id: servico.id, nome: servico.nome, exigeSinal: servico.exigeSinal },
      profissionais: quemFaz.map((v) => ({
        profissionalId: v.profissionalId,
        nome: v.nome,
        ...valoresDoProfissional(servico, v),
      })),
    };
  }

  /** Quantos dos ids são serviços deste salão (ativos ou não). */
  contarDoSalao(ids: string[]) {
    if (ids.length === 0) return Promise.resolve(0);
    return this.repository.contarDoSalao(this.contexto.salaoId, ids);
  }

  /** Página pública do salão: serviços que o cliente pode agendar, com valores por profissional. */
  /**
   * Catálogo da página pública. `sinalDoServico` (da agenda) diz o sinal cobrado
   * de qualquer cliente em cada serviço.
   */
  async catalogoOnline(
    sinalDoServico: (s: { precoCentavos: number; exigeSinal: boolean }) => number | null = () =>
      null,
  ): Promise<ServicoOnline[]> {
    const salaoId = this.contexto.salaoId;
    const [servicos, ativos] = await Promise.all([
      this.repository.catalogoOnline(salaoId),
      this.repository.profissionaisAtivos(salaoId),
    ]);
    return (
      servicos
        .map((s) => ({
          id: s.id,
          nome: s.nome,
          descricao: s.descricao,
          categoria: s.categoria,
          precoCentavos: s.precoCentavos,
          precoAPartirDe: s.precoAPartirDe,
          duracaoMin: s.duracaoMin,
          sinalCentavos: sinalDoServico(s),
          profissionais: quemFazOServico(
            s._count.profissionais,
            s.profissionais.map(paraVinculo),
            ativos,
          ).map((v) => ({ id: v.profissionalId, nome: v.nome, ...valoresDoProfissional(s, v) })),
        }))
        // Só aparece quem tem alguém para atender.
        .filter((s) => s.profissionais.length > 0)
    );
  }

  private nomeDuplicado() {
    return new ConflitoError('NOME_EM_USO', 'Já existe um serviço com este nome.');
  }
}

function paraVinculo(sp: {
  profissionalId: string;
  profissional: { nome: string };
  precoCentavos: number | null;
  duracaoMin: number | null;
}) {
  return {
    profissionalId: sp.profissionalId,
    nome: sp.profissional.nome,
    precoCentavos: sp.precoCentavos,
    duracaoMin: sp.duracaoMin,
  };
}
