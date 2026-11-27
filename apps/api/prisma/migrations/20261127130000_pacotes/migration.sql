-- Pacotes de serviços pré-pagos: venda na comanda e uso sessão a sessão.

ALTER TYPE "TipoItemComanda" ADD VALUE 'PACOTE';

CREATE TABLE "pacotes" (
    "id" UUID NOT NULL,
    "salao_id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "preco_centavos" INTEGER NOT NULL,
    "validade_dias" SMALLINT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pacotes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "pacotes_itens" (
    "pacote_id" UUID NOT NULL,
    "servico_id" UUID NOT NULL,
    "salao_id" UUID NOT NULL,
    "quantidade" SMALLINT NOT NULL,

    CONSTRAINT "pacotes_itens_pkey" PRIMARY KEY ("pacote_id","servico_id")
);

CREATE TABLE "pacotes_clientes" (
    "id" UUID NOT NULL,
    "salao_id" UUID NOT NULL,
    "cliente_id" UUID NOT NULL,
    "pacote_id" UUID NOT NULL,
    "comanda_item_id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "preco_centavos" INTEGER NOT NULL,
    "comprado_em" TIMESTAMP(3) NOT NULL,
    "valido_ate" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pacotes_clientes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "pacotes_clientes_itens" (
    "pacote_cliente_id" UUID NOT NULL,
    "servico_id" UUID NOT NULL,
    "salao_id" UUID NOT NULL,
    "quantidade" SMALLINT NOT NULL,
    "valor_sessao_centavos" INTEGER NOT NULL,

    CONSTRAINT "pacotes_clientes_itens_pkey" PRIMARY KEY ("pacote_cliente_id","servico_id")
);

ALTER TABLE "comanda_itens"
  ADD COLUMN "pacote_id" UUID,
  ADD COLUMN "pacote_cliente_id" UUID,
  ADD COLUMN "valor_pacote_centavos" INTEGER;

CREATE UNIQUE INDEX "pacotes_salao_id_nome_key" ON "pacotes"("salao_id", "nome");
CREATE INDEX "pacotes_salao_id_ativo_idx" ON "pacotes"("salao_id", "ativo");
CREATE UNIQUE INDEX "pacotes_clientes_comanda_item_id_key" ON "pacotes_clientes"("comanda_item_id");
CREATE INDEX "pacotes_clientes_salao_id_cliente_id_idx" ON "pacotes_clientes"("salao_id", "cliente_id");
CREATE INDEX "comanda_itens_pacote_cliente_id_idx" ON "comanda_itens"("pacote_cliente_id");

ALTER TABLE "pacotes" ADD CONSTRAINT "pacotes_salao_id_fkey" FOREIGN KEY ("salao_id") REFERENCES "saloes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "pacotes_itens" ADD CONSTRAINT "pacotes_itens_pacote_id_fkey" FOREIGN KEY ("pacote_id") REFERENCES "pacotes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "pacotes_itens" ADD CONSTRAINT "pacotes_itens_servico_id_fkey" FOREIGN KEY ("servico_id") REFERENCES "servicos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "pacotes_itens" ADD CONSTRAINT "pacotes_itens_salao_id_fkey" FOREIGN KEY ("salao_id") REFERENCES "saloes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "pacotes_clientes" ADD CONSTRAINT "pacotes_clientes_salao_id_fkey" FOREIGN KEY ("salao_id") REFERENCES "saloes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "pacotes_clientes" ADD CONSTRAINT "pacotes_clientes_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "pacotes_clientes" ADD CONSTRAINT "pacotes_clientes_pacote_id_fkey" FOREIGN KEY ("pacote_id") REFERENCES "pacotes"("id") ON DELETE NO ACTION ON UPDATE CASCADE;
ALTER TABLE "pacotes_clientes" ADD CONSTRAINT "pacotes_clientes_comanda_item_id_fkey" FOREIGN KEY ("comanda_item_id") REFERENCES "comanda_itens"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "pacotes_clientes_itens" ADD CONSTRAINT "pacotes_clientes_itens_pacote_cliente_id_fkey" FOREIGN KEY ("pacote_cliente_id") REFERENCES "pacotes_clientes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "pacotes_clientes_itens" ADD CONSTRAINT "pacotes_clientes_itens_servico_id_fkey" FOREIGN KEY ("servico_id") REFERENCES "servicos"("id") ON DELETE NO ACTION ON UPDATE CASCADE;
ALTER TABLE "pacotes_clientes_itens" ADD CONSTRAINT "pacotes_clientes_itens_salao_id_fkey" FOREIGN KEY ("salao_id") REFERENCES "saloes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "comanda_itens" ADD CONSTRAINT "comanda_itens_pacote_id_fkey" FOREIGN KEY ("pacote_id") REFERENCES "pacotes"("id") ON DELETE NO ACTION ON UPDATE CASCADE;
ALTER TABLE "comanda_itens" ADD CONSTRAINT "comanda_itens_pacote_cliente_id_fkey" FOREIGN KEY ("pacote_cliente_id") REFERENCES "pacotes_clientes"("id") ON DELETE NO ACTION ON UPDATE CASCADE;
