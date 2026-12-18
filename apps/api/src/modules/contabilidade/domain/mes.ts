/** "2026-12" -> primeiro e último dia do mês. */
export function diasDoMes(mes: string): { de: string; ate: string } {
  const [ano, m] = mes.split('-').map(Number);
  return { de: `${mes}-01`, ate: new Date(Date.UTC(ano, m, 0)).toISOString().slice(0, 10) };
}

/** Contrato assinado (ativo ou já encerrado) que valeu em algum dia do período. */
export function contratoValeuNoPeriodo(
  c: { status: string; inicioEm: string; encerradoEm: string | null },
  periodo: { de: string; ate: string },
): boolean {
  return (
    c.status !== 'RASCUNHO' &&
    c.inicioEm <= periodo.ate &&
    (!c.encerradoEm || c.encerradoEm >= periodo.de)
  );
}
