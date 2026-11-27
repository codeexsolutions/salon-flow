# Plano: sinal por Pix, pacotes e lembrete pelo WhatsApp

Status (27/11/2026):
- **Sinal por Pix: implementado**, seguindo as sugestões deste plano. As migrações ainda não foram aplicadas no banco.
- **Pacotes: implementados**, seguindo as sugestões deste plano. As migrações ainda não foram aplicadas no banco.
- **WhatsApp automático: adiado.** Por enquanto o lembrete vai por push, que é grátis.

Os três recursos foram os que faltaram na comparação com Trinks, Avec, Booksy e AppBarber.
Todos seguem a arquitetura em camadas (`docs/arquitetura.md`). As regras de negócio ficam em `domain/`, com teste unitário.

## Ordem sugerida

| # | Recurso | Esforço | Depende de fora? |
|---|---|---|---|
| 0 | Começar o cadastro na Meta (WhatsApp), **hoje**, em paralelo | 15 min seus + espera | Sim: a verificação da Meta pode levar dias |
| 1 | Sinal por Pix (confirmação manual) | 3–4 dias | Não |
| 2 | Pacotes de serviços | 4–5 dias | Não |
| 3 | Lembrete pelo WhatsApp com cota | 2–3 dias | Sim: Meta aprovada |

Se a Meta aprovar antes de terminarmos os pacotes, o WhatsApp passa na frente.

---

## 1. Sinal por Pix (opcional, desligado por padrão)

### Como funciona para o salão
- O salão liga em **Configurações → Sinal** e escolhe:
  - em quais serviços cobrar: todos ou só os marcados;
  - de quem cobrar: todos ou só quem já faltou;
  - o valor: fixo ou uma porcentagem do serviço;
  - o prazo para pagar;
  - a chave Pix.
- Na ficha do cliente há a opção **"Dispensar sinal"**.
- Na agenda, o horário aparece com a etiqueta **"Aguardando sinal"** e o botão **Confirmar sinal**.
- Se o prazo vencer sem confirmação, o horário é cancelado sozinho e volta a ficar livre.
- Ao abrir a comanda, o sinal já entra como pagamento Pix. O cliente paga só a diferença.

### Como funciona para o cliente
- Antes de confirmar, ele vê: "Este horário pede sinal de R$ 30. Pague até 14:35 para garantir."
- Ele vê também a regra de cancelamento.
- Depois de confirmar, aparecem o **QR Code e o Pix "copia e cola"** com o valor já preenchido, e o botão "Já paguei", que avisa o salão no sino.
- Em "Meus agendamentos", o horário mostra "Aguardando confirmação do sinal" até o salão confirmar.

### Banco de dados (migração)
- `ConfigSinal` (1 por salão):
  - `ativo` (padrão false)
  - `servicos` (TODOS | ESCOLHIDOS)
  - `clientes` (TODOS | QUEM_FALTOU)
  - `faltasParaExigir` (padrão 1)
  - `tipoValor` (FIXO | PERCENTUAL), `valorCentavos`, `percentualBps`
  - `prazoMinutos` (padrão 30)
  - `chavePix`, `nomeRecebedor`, `cidadeRecebedor` (necessários para montar o Pix)
- `Servico.exigeSinal` (padrão false).
- `Cliente.dispensaSinal` (padrão false).
- Em `Agendamento`:
  - `sinalCentavos`
  - `sinalStatus` (PENDENTE | PAGO | A_DEVOLVER | DEVOLVIDO | RETIDO)
  - `sinalExpiraEm`, `sinalPagoEm`, `sinalConfirmadoPorId`

  Não criamos um status novo de agendamento. Ele continua `AGENDADO`, porque um status novo mexeria em `STATUS_QUE_OCUPAM`, nas transições e em todas as telas. O horário com sinal pendente já ocupa a agenda como qualquer `AGENDADO`.

### API
- **Domínio:**
  - `precisaDeSinal(config, servico, cliente, faltas)` e `valorDoSinal(...)`;
  - `pixCopiaECola(chave, nome, cidade, valor, referencia)`, que monta o "BR Code" estático do Banco Central sem serviço externo;
  - testes para as três funções.
- **`agendarPeloApp`:** calcula se precisa de sinal e grava os campos com `sinalExpiraEm = agora + prazo`.
- **Novas rotas:**
  - painel: `POST /agendamentos/:id/sinal/confirmar`, `.../sinal/devolvido` e `.../sinal/reter` (permissão AGENDA ou CAIXA);
  - cliente: `POST /meus-agendamentos/:id/ja-paguei`, que gera a notificação para a equipe.
- **Agendador:** cancela os sinais vencidos a cada 5 min.
- **Comanda:** ao abrir a partir de um agendamento com sinal PAGO, cria um `Pagamento` PIX com o valor do sinal.
- **Lembrete:** não é enviado enquanto o sinal estiver PENDENTE.

### Atenção: o agendador hoje só liga com o push configurado
`AgendadorNotificacoes.onApplicationBootstrap` só roda se `push.ativo`. O vencimento de sinal (e depois o WhatsApp) não pode depender do push. Vamos separar: um agendador geral de tarefas e o push como uma das tarefas.

### Decisões que são suas
1. **Se o cliente faltar, o sinal retido entra no faturamento.** O profissional ganha comissão sobre ele? Sugestão: **não**. O sinal entra como receita do salão, numa comanda "Sinal retido" sem comissão.
2. **Se o cliente cancelar dentro do prazo (até 2 h antes):** no começo, o sinal fica "A devolver" e a recepção devolve pelo banco e marca no sistema. Transformar o sinal em **crédito** para o próximo horário exige um saldo por cliente, e eu deixaria para uma segunda etapa.
3. **Horários marcados pela recepção não pedem sinal.** Depois podemos pôr uma opção "cobrar sinal" no painel.

---

## 2. Pacotes de serviços

O pacote é **pré-pago**: o cliente compra, por exemplo, "4 escovas por R$ 160" ou "Pacote noiva" e vai usando, dentro de uma validade.
O **clube de assinatura** (mensalidade recorrente) fica para depois, porque precisa de cobrança automática todo mês. Enquanto isso, ele pode ser imitado com um pacote mensal renovado na comanda.

### Como funciona
- Em **Serviços → Pacotes**, o salão cria o pacote com nome, preço, validade em dias e os serviços com quantidade.
- **Venda:** o pacote é lançado na comanda como um item, e o pagamento é feito normalmente.
- **Uso:**
  - Ao lançar um serviço na comanda de um cliente que tem pacote com saldo, aparece **"Usar pacote (restam 3)"**.
  - O item sai com valor R$ 0 para o cliente.
  - Ao fechar, o saldo do pacote diminui.
- **Ficha do cliente e app do cliente:** mostram os pacotes ativos, o saldo e a validade.
- **Reabrir a comanda** devolve as sessões usadas.

### Banco de dados (migração)
- `Pacote` (salaoId, nome, precoCentavos, validadeDias, ativo) e `PacoteItem` (pacoteId, servicoId, quantidade).
- `PacoteCliente` (salaoId, clienteId, pacoteId, comandaItemId da venda, compradoEm, validoAte, status ATIVO | ESGOTADO | VENCIDO | CANCELADO).
- `TipoItemComanda` ganha `PACOTE`.
- `ComandaItem` ganha:
  - `pacoteClienteId` (preenchido quando o item usa um pacote);
  - `valorReferenciaCentavos` (o valor proporcional da sessão, para calcular a comissão).
- O saldo é calculado: quantidade comprada menos os itens fechados que usaram o pacote. Não guardamos um contador separado, que poderia ficar diferente das comandas.

### Regras (domínio, com testes)
- Valor de cada sessão = preço do pacote ÷ total de sessões (com o arredondamento distribuído na última sessão).
- Não se pode usar pacote vencido, esgotado ou de outro serviço.
- A fidelidade dá pontos **na venda** do pacote, não em cada uso (para não pontuar duas vezes).

### Decisões que são suas
1. **Comissão:** sugestão: **no uso**, sobre o valor proporcional da sessão. É o que o profissional entende como justo: ele ganha quando trabalha. A alternativa é pagar comissão na venda.
2. **Faturamento:** a receita conta **na venda**, quando o dinheiro entra. O relatório mostra à parte "sessões de pacote usadas".
3. **O cliente pode comprar pacote pelo app?** Sugestão: **ainda não**. No começo a venda é só pela recepção, porque a compra online depende de pagamento automático.

---

## 3. Lembrete pelo WhatsApp (com cota por plano)

### O que você faz na Meta (pode começar já)
1. Verificar a empresa no **Meta Business** (business.facebook.com).
2. Criar um app em **Meta for Developers**, adicionar o produto **WhatsApp** (Cloud API, direto com a Meta, sem intermediário).
3. Registrar um **número só do SalonFlow**. Ele não pode estar em uso no app do WhatsApp.
4. Criar o modelo de mensagem **`lembrete_horario`**, categoria **Utilidade**, em português. Por exemplo:
   > Olá, {{1}}! Lembrete do seu horário no **{{2}}**: {{3}}, {{4}}, com {{5}}. Se precisar remarcar, fale com o salão.
5. Gerar um **token permanente** (usuário do sistema).
6. Colocar o token e o ID do número **direto nas variáveis do Railway**. Não mande o token pelo chat.

### Como funciona
- **Quem libera o WhatsApp para cada salão é você** (SalonFlow), junto com a cota do plano. O salão não liga sozinho.
- **Quem recebe:** o WhatsApp vai **só para quem não tem o app com notificações ativas**. Quem tem o app recebe o push, que é grátis. Isso economiza boa parte da cota.
- **Quando a cota do mês acaba:** o envio para, e o salão continua com o push e com o botão manual "Lembrar pelo WhatsApp".
- **Em Mensagens, o salão vê:** "WhatsApp automático: 87 de 150 usados em novembro".

### Banco de dados (migração)
- `Salao.cotaWhatsappMensal` (null = sem WhatsApp automático).
- `EnvioWhatsapp`: salaoId, agendamentoId, tipo, telefone, idDaMensagemNaMeta, status (ENVIADO | FALHOU), erro, criadoEm. Serve para contar a cota, investigar falhas e saber o custo.

### API
- **`WhatsappService`:** chamada HTTP simples à Cloud API, sem biblioteca.
- **Telefone:** o número é convertido para o formato `+55DDDNUMERO`. Telefone sem DDD é ignorado e registrado como FALHOU.
- **Agendador:** no mesmo laço do lembrete, decide entre push e WhatsApp. A regra de decisão fica no domínio, com testes.
- **Respeita:** `Cliente.recebeNotificacoes`.
- **Fase 2:** webhook da Meta para status "entregue/lido" e para respostas do cliente.

### Achado no código atual
O lembrete por push **não confere `recebeNotificacoes`** (`agendamentosParaLembrete` em `notificacoes.repository.ts`), mas o pedido de avaliação confere. Pelo comentário no schema, o salão desliga lembretes por cliente nesse campo. Vale corrigir junto.

### Decisões que são suas
1. Cotas por plano. Sugestão: Solo 150, Equipe 400, Salão 800. Na fase de testes, 100 por fundador.
2. Como você ajusta a cota de cada salão. Ainda não existe uma área de "administrador do SalonFlow". Para o piloto, uma rota interna protegida resolve; uma tela de superadmin vem depois.
3. Consentimento: incluir no cadastro do cliente o aviso "Você pode receber lembretes pelo WhatsApp".

---

## Resumo das decisões pendentes

| Tema | Sugestão |
|---|---|
| Sinal retido na falta tem comissão? | Não |
| Cancelamento no prazo | "A devolver" manual agora, crédito depois |
| Comissão de pacote | No uso, valor proporcional |
| Pacote vendido pelo app | Ainda não |
| WhatsApp para quem tem push | Não, só para quem não tem o app |
| Cotas de WhatsApp | 150 / 400 / 800 por mês; 100 na fase de testes |
