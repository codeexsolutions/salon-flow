-- Cadastro fiscal do salão e dos profissionais (regime, documento, abertura).

CREATE TYPE "RegimeSalao" AS ENUM ('NANOEMPREENDEDOR', 'MEI', 'SIMPLES_NACIONAL', 'LUCRO_PRESUMIDO', 'LUCRO_REAL');
CREATE TYPE "RegimeProfissional" AS ENUM ('NANOEMPREENDEDOR', 'MEI', 'CNPJ_TECNICO', 'EMPRESA', 'EMPREGADO');

CREATE TABLE "dados_fiscais_saloes" (
    "salao_id" UUID NOT NULL,
    "razao_social" TEXT,
    "documento" TEXT,
    "inscricao_municipal" TEXT,
    "regime" "RegimeSalao",
    "inicio_atividade_em" DATE,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dados_fiscais_saloes_pkey" PRIMARY KEY ("salao_id")
);

CREATE TABLE "dados_fiscais_profissionais" (
    "profissional_id" UUID NOT NULL,
    "salao_id" UUID NOT NULL,
    "regime" "RegimeProfissional",
    "documento" TEXT,
    "inicio_atividade_em" DATE,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dados_fiscais_profissionais_pkey" PRIMARY KEY ("profissional_id")
);

CREATE INDEX "dados_fiscais_profissionais_salao_id_idx" ON "dados_fiscais_profissionais"("salao_id");

ALTER TABLE "dados_fiscais_saloes" ADD CONSTRAINT "dados_fiscais_saloes_salao_id_fkey" FOREIGN KEY ("salao_id") REFERENCES "saloes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "dados_fiscais_profissionais" ADD CONSTRAINT "dados_fiscais_profissionais_profissional_id_fkey" FOREIGN KEY ("profissional_id") REFERENCES "profissionais"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "dados_fiscais_profissionais" ADD CONSTRAINT "dados_fiscais_profissionais_salao_id_fkey" FOREIGN KEY ("salao_id") REFERENCES "saloes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Aproveita o que já foi digitado no contrato mais recente.
INSERT INTO "dados_fiscais_saloes" ("salao_id", "razao_social", "documento", "atualizado_em")
SELECT DISTINCT ON ("salao_id") "salao_id", "salao_razao_social", "salao_documento", CURRENT_TIMESTAMP
FROM "contratos_parceria"
ORDER BY "salao_id", "criado_em" DESC;

INSERT INTO "dados_fiscais_profissionais" ("profissional_id", "salao_id", "regime", "documento", "atualizado_em")
SELECT DISTINCT ON ("profissional_id") "profissional_id", "salao_id",
  CASE WHEN "profissional_mei" AND length("profissional_documento") = 14 THEN 'MEI'::"RegimeProfissional" END,
  "profissional_documento", CURRENT_TIMESTAMP
FROM "contratos_parceria"
ORDER BY "profissional_id", "criado_em" DESC;
