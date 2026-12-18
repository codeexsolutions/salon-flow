import {
  formatarDocumento,
  formatarPreco,
  mesPorExtenso,
  resumoDoContador,
  ROTULO_FORMA_MOVIMENTO_CAIXA,
  ROTULO_FORMA_PAGAMENTO,
  ROTULO_REGIME_PROFISSIONAL,
  ROTULO_REGIME_SALAO,
  type RelatorioContador,
} from '@salonflow/shared';

const DESTAQUES = ['Total cobrado dos clientes', 'Parte do salão'];
const peso = (rotulo: string) => (DESTAQUES.includes(rotulo) ? 'font-semibold' : 'font-normal');
const celula = 'border-b border-neutral-300 py-1.5 pr-3 text-left align-top last:pr-0';
const numero = `${celula} text-right tabular-nums whitespace-nowrap`;

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-base font-semibold break-after-avoid">{titulo}</h2>
      {children}
    </section>
  );
}

/** Tabela que rola de lado no celular, sem cortar na impressão. */
function Tabela({
  colunas,
  children,
}: {
  colunas: [string, boolean?][];
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-x-auto print:overflow-visible">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            {colunas.map(([rotulo, ehNumero]) => (
              <th
                key={rotulo}
                className={`${ehNumero ? numero : celula} text-xs font-semibold text-neutral-600`}
              >
                {rotulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

/** Fechamento do mês pronto para imprimir ou salvar em PDF. */
export function DocumentoContador({ relatorio: r }: { relatorio: RelatorioContador }) {
  const { salao, movimentos } = r;
  const cadastro = [
    salao.documento && `CNPJ/CPF ${formatarDocumento(salao.documento)}`,
    salao.inscricaoMunicipal && `Inscrição municipal ${salao.inscricaoMunicipal}`,
    salao.regime ? ROTULO_REGIME_SALAO[salao.regime] : 'Regime não informado',
  ].filter(Boolean);

  return (
    <article className="flex flex-col gap-6 rounded-2xl border border-borda bg-white p-5 text-sm text-black sm:p-8 print:border-0 print:p-0">
      <style>{'@page { size: A4; margin: 1.5cm; }'}</style>

      <header>
        <p className="text-xs text-neutral-600">Relatório do mês · {mesPorExtenso(r.mes)}</p>
        <p className="text-xl font-semibold">{salao.razaoSocial ?? salao.nome}</p>
        <p className="text-neutral-600">{cadastro.join(' · ')}</p>
      </header>

      <Bloco titulo="Resumo">
        <table className="w-full border-collapse">
          <tbody>
            {resumoDoContador(r).map((l) => (
              <tr key={l.rotulo}>
                <th scope="row" className={`${celula} ${peso(l.rotulo)}`}>
                  {l.rotulo}
                </th>
                <td className={`${numero} ${peso(l.rotulo)}`}>{formatarPreco(l.centavos)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-neutral-600">
          {r.totais.comandas} comanda(s) fechada(s). A parte do salão é o total cobrado menos a
          parte dos profissionais, antes das taxas das maquininhas.
        </p>
      </Bloco>

      <Bloco titulo="Profissionais">
        {r.profissionais.length === 0 ? (
          <p className="text-neutral-600">Nenhum serviço no mês.</p>
        ) : (
          <Tabela
            colunas={[
              ['Profissional'],
              ['Situação'],
              ['Contrato'],
              ['Serviços', true],
              ['Valor', true],
              ['Parte do profissional', true],
            ]}
          >
            {r.profissionais.map((p) => (
              <tr key={p.profissionalId} className="break-inside-avoid">
                <td className={celula}>
                  {p.nome}
                  <span className="block text-xs whitespace-nowrap text-neutral-600">
                    {p.documento ? formatarDocumento(p.documento) : 'Documento não informado'}
                  </span>
                </td>
                <td className={celula}>
                  {p.regime ? ROTULO_REGIME_PROFISSIONAL[p.regime] : 'Não informada'}
                </td>
                <td className={celula}>{p.temContrato ? 'Sim' : 'Não'}</td>
                <td className={numero}>{p.servicos}</td>
                <td className={numero}>{formatarPreco(p.valorCentavos)}</td>
                <td className={numero}>{formatarPreco(p.comissaoCentavos)}</td>
              </tr>
            ))}
          </Tabela>
        )}
        <p className="text-xs text-neutral-600">
          O valor é antes do desconto da comanda. Na sessão de pacote o cliente já pagou antes: o
          serviço aparece com valor zero, mas gera a parte do profissional. A parte do mês inclui o
          que ainda não foi pago.
        </p>
      </Bloco>

      {r.porForma.length > 0 && (
        <Bloco titulo="Recebido por forma de pagamento">
          <Tabela colunas={[['Forma'], ['Valor', true], ['Taxas', true]]}>
            {r.porForma.map((f) => (
              <tr key={f.forma}>
                <td className={celula}>{ROTULO_FORMA_PAGAMENTO[f.forma]}</td>
                <td className={numero}>{formatarPreco(f.valorCentavos)}</td>
                <td className={numero}>{formatarPreco(f.taxasCentavos)}</td>
              </tr>
            ))}
          </Tabela>
        </Bloco>
      )}

      {movimentos.lista.length > 0 && (
        <Bloco titulo="Entradas e saídas avulsas do caixa">
          <Tabela colunas={[['Data'], ['Motivo'], ['Forma'], ['Valor', true]]}>
            {movimentos.lista.map((m, i) => (
              <tr key={i} className="break-inside-avoid">
                <td className={celula}>{m.data.split('-').reverse().join('/')}</td>
                <td className={celula}>{m.motivo}</td>
                <td className={celula}>{ROTULO_FORMA_MOVIMENTO_CAIXA[m.forma]}</td>
                <td className={numero}>
                  {formatarPreco(m.tipo === 'ENTRADA' ? m.valorCentavos : -m.valorCentavos)}
                </td>
              </tr>
            ))}
          </Tabela>
          <p className="text-xs text-neutral-600">
            Entradas: {formatarPreco(movimentos.entradasCentavos)} · Saídas:{' '}
            {formatarPreco(movimentos.saidasCentavos)}. Não entram no resumo acima.
            {movimentos.lista.length >= 200 &&
              ' A lista mostra só os 200 lançamentos mais recentes.'}
          </p>
        </Bloco>
      )}

      <footer className="text-xs text-neutral-600">
        Gerado pelo SalonFlow com as comandas fechadas no mês. Documento de apoio: não substitui
        nota fiscal nem a apuração de impostos pelo contador.
      </footer>
    </article>
  );
}
