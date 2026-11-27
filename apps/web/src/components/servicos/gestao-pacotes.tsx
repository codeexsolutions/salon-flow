'use client';

import { useState, useTransition } from 'react';
import { Package, Plus, Trash2 } from 'lucide-react';
import {
  centavosParaTexto,
  formatarPreco,
  textoParaCentavos,
  type PacoteDto,
  type ServicoResumo,
} from '@salonflow/shared';
import { salvarPacote } from '@/app/admin/(painel)/servicos/pacotes/actions';
import {
  Campo,
  classeBotaoPrimario,
  classeBotaoSecundario,
  classeInput,
  MensagemForm,
} from '@/components/ui/campo';

interface Rascunho {
  nome: string;
  descricao: string;
  preco: string;
  validadeDias: number;
  ativo: boolean;
  itens: { servicoId: string; quantidade: number }[];
}

const NOVO: Rascunho = {
  nome: '',
  descricao: '',
  preco: '',
  validadeDias: 90,
  ativo: true,
  itens: [],
};

function deDto(p: PacoteDto): Rascunho {
  return {
    nome: p.nome,
    descricao: p.descricao ?? '',
    preco: centavosParaTexto(p.precoCentavos),
    validadeDias: p.validadeDias,
    ativo: p.ativo,
    itens: p.itens.map((i) => ({ servicoId: i.servicoId, quantidade: i.quantidade })),
  };
}

/** Lista de pacotes do salão, com criação e edição (só o dono edita). */
export function GestaoPacotes({
  pacotes,
  servicos,
  podeEditar,
}: {
  pacotes: PacoteDto[];
  servicos: ServicoResumo[];
  podeEditar: boolean;
}) {
  /** null = nada aberto; 'novo' = criando; id = editando. */
  const [editando, setEditando] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-4">
      {podeEditar && editando !== 'novo' && (
        <button
          type="button"
          onClick={() => setEditando('novo')}
          className={`${classeBotaoPrimario} self-start`}
        >
          <Plus className="size-4" aria-hidden /> Novo pacote
        </button>
      )}
      {editando === 'novo' && (
        <FormPacote
          inicial={NOVO}
          servicos={servicos}
          aoTerminar={() => setEditando(null)}
          id={null}
        />
      )}

      {pacotes.length === 0 && editando !== 'novo' ? (
        <p className="rounded-xl border border-dashed border-borda p-8 text-center text-sm text-suave">
          Nenhum pacote ainda. Exemplos: &ldquo;4 escovas&rdquo;, &ldquo;Mãos e pés do mês&rdquo;,
          &ldquo;Pacote noiva&rdquo;.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {pacotes.map((p) =>
            editando === p.id ? (
              <li key={p.id}>
                <FormPacote
                  id={p.id}
                  inicial={deDto(p)}
                  servicos={servicos}
                  aoTerminar={() => setEditando(null)}
                />
              </li>
            ) : (
              <li
                key={p.id}
                className={`flex flex-wrap items-start gap-3 rounded-2xl border border-borda bg-superficie p-4 ${p.ativo ? '' : 'opacity-60'}`}
              >
                <Package className="mt-0.5 size-5 shrink-0 text-dourado" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {p.nome}
                    {!p.ativo && <span className="ml-2 text-xs text-suave">(fora de venda)</span>}
                  </p>
                  <p className="text-sm text-suave">
                    {p.itens.map((i) => `${i.quantidade}× ${i.servico}`).join(' + ')} · validade de{' '}
                    {p.validadeDias} dias
                  </p>
                  {p.descricao && <p className="mt-1 text-sm">{p.descricao}</p>}
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatarPreco(p.precoCentavos)}</p>
                  {p.valorAvulsoCentavos > p.precoCentavos && (
                    <p className="text-xs text-sucesso">
                      economia de {formatarPreco(p.valorAvulsoCentavos - p.precoCentavos)}
                    </p>
                  )}
                </div>
                {podeEditar && (
                  <button
                    type="button"
                    onClick={() => setEditando(p.id)}
                    className={classeBotaoSecundario}
                  >
                    Editar
                  </button>
                )}
              </li>
            ),
          )}
        </ul>
      )}

      <div className="rounded-xl bg-nude/50 p-4 text-sm text-suave">
        <p className="font-medium text-foreground">Como usar</p>
        <ul className="mt-1 list-disc pl-5">
          <li>
            Na comanda do cliente, use &ldquo;Vender pacote&rdquo;. Ao fechar, ele fica na ficha do
            cliente.
          </li>
          <li>
            Nos próximos atendimentos, toque em &ldquo;Usar pacote&rdquo; no serviço: o cliente não
            paga de novo e a sessão sai do saldo.
          </li>
          <li>A comissão do profissional sai em cada uso, sobre o valor da sessão.</li>
        </ul>
      </div>
    </div>
  );
}

function FormPacote({
  id,
  inicial,
  servicos,
  aoTerminar,
}: {
  id: string | null;
  inicial: Rascunho;
  servicos: ServicoResumo[];
  aoTerminar: () => void;
}) {
  const [d, setD] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const mudar = <K extends keyof Rascunho>(campo: K, valor: Rascunho[K]) =>
    setD((x) => ({ ...x, [campo]: valor }));

  const disponiveis = servicos.filter((s) => !d.itens.some((i) => i.servicoId === s.id));
  const avulso = d.itens.reduce(
    (soma, i) =>
      soma + (servicos.find((s) => s.id === i.servicoId)?.precoCentavos ?? 0) * i.quantidade,
    0,
  );

  function salvar(evento: React.FormEvent) {
    evento.preventDefault();
    setErro(null);
    iniciar(async () => {
      const r = await salvarPacote(id, {
        nome: d.nome,
        descricao: d.descricao,
        precoCentavos: textoParaCentavos(d.preco) ?? 0,
        validadeDias: d.validadeDias,
        ativo: d.ativo,
        itens: d.itens,
      });
      if (r.ok) aoTerminar();
      else setErro(r.erro);
    });
  }

  return (
    <form
      onSubmit={salvar}
      className="flex flex-col gap-4 rounded-2xl border border-primaria/30 bg-superficie p-4 text-sm"
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem_9rem]">
        <Campo rotulo="Nome do pacote">
          <input
            required
            value={d.nome}
            onChange={(e) => mudar('nome', e.target.value)}
            placeholder="4 escovas"
            className={classeInput}
          />
        </Campo>
        <Campo rotulo="Preço do pacote">
          <div className="flex items-center rounded-lg border border-borda">
            <span className="pl-3 text-suave">R$</span>
            <input
              required
              inputMode="decimal"
              value={d.preco}
              onChange={(e) => mudar('preco', e.target.value)}
              placeholder="0,00"
              className="min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
            />
          </div>
        </Campo>
        <Campo rotulo="Validade (dias)">
          <input
            type="number"
            min={1}
            max={730}
            value={d.validadeDias}
            onChange={(e) => mudar('validadeDias', Number(e.target.value))}
            className={classeInput}
          />
        </Campo>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-medium">Serviços incluídos</legend>
        {d.itens.map((item, k) => {
          const servico = servicos.find((s) => s.id === item.servicoId);
          return (
            <div key={item.servicoId} className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={100}
                value={item.quantidade}
                onChange={(e) =>
                  mudar(
                    'itens',
                    d.itens.map((x, j) =>
                      j === k ? { ...x, quantidade: Number(e.target.value) } : x,
                    ),
                  )
                }
                aria-label="Sessões"
                className={`${classeInput} w-20`}
              />
              <span className="flex-1">
                × {servico?.nome ?? 'Serviço inativo'}
                {servico && (
                  <span className="ml-1 text-xs text-suave">
                    ({formatarPreco(servico.precoCentavos)} avulso)
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={() =>
                  mudar(
                    'itens',
                    d.itens.filter((_, j) => j !== k),
                  )
                }
                aria-label="Remover serviço"
                className="p-1 text-suave hover:text-perigo"
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </div>
          );
        })}
        {disponiveis.length > 0 && (
          <select
            value=""
            onChange={(e) =>
              e.target.value &&
              mudar('itens', [...d.itens, { servicoId: e.target.value, quantidade: 1 }])
            }
            aria-label="Adicionar serviço ao pacote"
            className={classeInput}
          >
            <option value="">+ adicionar serviço</option>
            {disponiveis.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nome} · {formatarPreco(s.precoCentavos)}
              </option>
            ))}
          </select>
        )}
        {avulso > 0 && (
          <p className="text-xs text-suave">
            Avulso sairia {formatarPreco(avulso)}
            {(textoParaCentavos(d.preco) ?? 0) > 0 &&
              (textoParaCentavos(d.preco) ?? 0) < avulso &&
              ` · o cliente economiza ${formatarPreco(avulso - (textoParaCentavos(d.preco) ?? 0))}`}
          </p>
        )}
      </fieldset>

      <Campo rotulo="Descrição (opcional)">
        <textarea
          rows={2}
          maxLength={300}
          value={d.descricao}
          onChange={(e) => mudar('descricao', e.target.value)}
          className={classeInput}
        />
      </Campo>

      {id && (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={d.ativo}
            onChange={(e) => mudar('ativo', e.target.checked)}
          />
          À venda (desmarque para parar de vender; quem já comprou continua usando)
        </label>
      )}

      {erro && <MensagemForm sucesso={false} mensagem={erro} />}
      <div className="flex gap-2">
        <button type="submit" disabled={pendente} className={classeBotaoPrimario}>
          {pendente ? 'Salvando…' : id ? 'Salvar pacote' : 'Criar pacote'}
        </button>
        <button type="button" onClick={aoTerminar} className={classeBotaoSecundario}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
