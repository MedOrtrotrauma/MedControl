# Project memory

## Product intent & audience

- Sistema de gestão de clínica (operação em português) com módulos de lançamentos de procedimentos particulares, repasses a médicos e relatórios.
- Novo menu **Repasse Particular**: lê os mesmos lançamentos do menu **Particulares** (dados digitados uma única vez), destinado a realizar/gestir pagamentos de repasse a médicos.
- Fluxo do Repasse Particular: botão "Realizar repasse" abre modal com filtros (médico, período, procedimento — todos ou um, unidade — todas ou uma, status pendentes/pagos/ambos); listagem mostra procedimentos, valor bruto, descontos (medicação, insumos, outros custos, imposto, taxa da operadora, valor da clínica) e repasse líquido; checkboxes por linha + botão "Pagar selecionados" marca como pago com data do dia; após pagar, "Emitir relatório de repasse" gera comprovante de pagamento para impressão/PDF em papel timbrado, com lançamentos pagos, totais e campos de assinatura.
- Menu visível para perfis administrativo e médicos.
- Menu **Relatório de particulares** já lê os mesmos dados e exibe status; quando um repasse é pago no novo menu, aparece como "Pago" lá automaticamente — nenhuma alteração necessária nele.

## Brand personality & voice

- Interface e comunicações em português; linguagem de domínio clínico/financeiro (repasses, lançamentos, comprovantes).

## Visual design & UX direction

- Navegação via barra lateral com itens de menu (Particulares, Repasse Particular, Relatórios).
- Padrões estabelecidos: modais com filtros para consultas, listagens com totais resumidos, checkboxes para seleção em lote, confirmação antes de ações de pagamento.
- Comprovantes/relatórios gerados como documentos para impressão/PDF em papel timbrado da clínica, incluindo campos de assinatura.

## Decisions, constraints & rationale

- Stack: Vite + React; dados em banco (Supabase-like) com query helpers em camada de dados própria.
- Repasse Particular reutiliza a tabela de particulares — sem duplicação de digitação.
- Correção de schema aplicada: coluna `valor_clinica` criada na tabela de particulares (a tela Particulares já tentava salvá-la, mas a coluna não existia). Lançamentos antigos feitos com erro podem falhar; novos funcionam normalmente.
- Pagamento grava data de pagamento = dia atual.

## Open questions & assumptions

- Assumido que permissões (RLS/policies) já cobrem a nova tela; não houve ajuste de policies além do existente.
- Regras de quem pode marcar pagamento (admin vs. médico) ainda não detalhadas.
- Formato/destino do comprovante (impressão vs. download PDF direto) pode precisar de refinamento.