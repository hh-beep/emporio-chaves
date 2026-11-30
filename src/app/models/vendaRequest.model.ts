export interface ItemVendaRequestModel {
  itemId: number,
  quantidade: number
}

export interface VendaRequestModel {
  formaPagamento: string,
  usuarioId: number,
  clienteId?: number,
  valorRecebido: number,
  itens: ItemVendaRequestModel[]
}
