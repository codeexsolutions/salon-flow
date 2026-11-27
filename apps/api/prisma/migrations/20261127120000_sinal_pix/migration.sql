-- Sinal por Pix ao agendar pelo app (opcional, desligado por padrão).

CREATE TYPE "StatusSinal" AS ENUM ('PENDENTE', 'PAGO', 'A_DEVOLVER', 'DEVOLVIDO', 'RETIDO');
CREATE TYPE "SinalServicos" AS ENUM ('TODOS', 'ESCOLHIDOS');
CREATE TYPE "SinalClientes" AS ENUM ('TODOS', 'QUEM_FALTOU');
CREATE TYPE "SinalTipoValor" AS ENUM ('FIXO', 'PERCENTUAL');

ALTER TABLE "servicos" ADD COLUMN "exige_sinal" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "clientes" ADD COLUMN "dispensa_sinal" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "agendamentos"
  ADD COLUMN "sinal_centavos" INTEGER,
  ADD COLUMN "sinal_status" "StatusSinal",
  ADD COLUMN "sinal_expira_em" TIMESTAMP(3),
  ADD COLUMN "sinal_pago_em" TIMESTAMP(3),
  ADD COLUMN "sinal_confirmado_por_id" UUID;

CREATE INDEX "agendamentos_sinal_status_sinal_expira_em_idx" ON "agendamentos"("sinal_status", "sinal_expira_em");

CREATE TABLE "config_sinal" (
    "salao_id" UUID NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT false,
    "servicos" "SinalServicos" NOT NULL DEFAULT 'ESCOLHIDOS',
    "clientes" "SinalClientes" NOT NULL DEFAULT 'TODOS',
    "faltas_para_exigir" SMALLINT NOT NULL DEFAULT 1,
    "tipo_valor" "SinalTipoValor" NOT NULL DEFAULT 'PERCENTUAL',
    "valor_centavos" INTEGER NOT NULL DEFAULT 3000,
    "percentual_bps" INTEGER NOT NULL DEFAULT 3000,
    "prazo_minutos" SMALLINT NOT NULL DEFAULT 30,
    "chave_pix" TEXT NOT NULL DEFAULT '',
    "nome_recebedor" TEXT NOT NULL DEFAULT '',
    "cidade_recebedor" TEXT NOT NULL DEFAULT '',
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "config_sinal_pkey" PRIMARY KEY ("salao_id")
);

ALTER TABLE "config_sinal" ADD CONSTRAINT "config_sinal_salao_id_fkey" FOREIGN KEY ("salao_id") REFERENCES "saloes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
