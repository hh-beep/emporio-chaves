# Relatório 04: CRUD de Vendas no front-end

**Data:** 2026-11-30  |  **Branch:** `implement/nginx`  |  **Commits:** `63efcdb`, `9390cb0`

## O que foi feito
- Models: `VendaResponseModel`, `VendaRequestModel`, `ClienteResponseModel`.
- Repositories: `VendasRepository` (listar, buscar por id, criar), `ClientesRepository` (listar).
- Services: `VendasService`, `ClientesService`.
- Views:
  - `/sistema/vendas` — listagem de vendas (tabela com data, cliente, forma, total, ver detalhe).
  - `/sistema/vendas/adicionar` — formulário de nova venda (forma de pagamento, cliente opcional, valor recebido, seleção de itens com quantidade, cálculo de total, envio para `POST /api/vendas`).
  - `/sistema/vendas/:id` — detalhe da venda com itens.
- Rota e menu lateral atualizados (link "Vendas").

## Por que foi feito
- O back-end possui sistema de vendas (VendaController) não exposto no front. Requisito de entrega inclui CRUD do PDV; o front precisava consumir vendas.

## Como testar
- `ng build --configuration production` → OK.
- Login → menu "Vendas" → listar; "Nova Venda" → selecionar itens → registrar → redireciona para listagem.
- Requer back-end rodando com endpoints `/vendas`, `/itens`, `/clientes`.

## Conceitos
- Formulário reativo (FormBuilder/FormGroup) com validação.
- Comunicação com API via serviço/repository (padrão do projeto).
- Cálculo de total no cliente a partir dos itens selecionados.

## Pendências
- Back-end não possui DELETE/PUT de venda (apenas listar, buscar, criar). Front implementou apenas o que o back suporta.
- Edição/exclusão de venda ficam como evolução futura (back precisa expor).
- `usuarioId` vem do usuário logado (localStorage). Se o back validar via JWT, o interceptor já envia o token.
