import type { FiscalProfissionalInput, FiscalSalaoInput } from '@salonflow/shared';
import type { DadosFiscaisProfissional, DadosFiscaisSalao } from '../../generated/prisma/client.js';

const data = (d: Date | null | undefined) => d?.toISOString().slice(0, 10) ?? null;

/** Sem cadastro ainda = tudo em branco. */
export function paraFiscalSalao(d: DadosFiscaisSalao | null): FiscalSalaoInput {
  return {
    razaoSocial: d?.razaoSocial ?? null,
    documento: d?.documento ?? null,
    inscricaoMunicipal: d?.inscricaoMunicipal ?? null,
    regime: d?.regime ?? null,
    inicioAtividadeEm: data(d?.inicioAtividadeEm),
  };
}

export function paraFiscalProfissional(
  d: DadosFiscaisProfissional | null | undefined,
): FiscalProfissionalInput {
  return {
    regime: d?.regime ?? null,
    documento: d?.documento ?? null,
    inicioAtividadeEm: data(d?.inicioAtividadeEm),
  };
}
