export interface ItemVendaResponseModel {
  itemId: number,
  itemNome: string,
  quantidade: number,
  precoUnitario: number,
  subtotal: number
}

export interface VendaResponseModel {
  id: number,
  data: string,
  valorTotal: number,
  valorRecebido: number,
  formaPagamento: string,
  usuarioId: number,
  usuarioNome: string,
  clienteId?: number,
  clienteNome?: string,
  itens: ItemVendaResponseModel[]
}
