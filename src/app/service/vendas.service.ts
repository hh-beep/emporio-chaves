import { inject, Injectable } from "@angular/core";
import { Observable, tap } from "rxjs";
import { VendasRepository } from "../repository/vendas.repository";
import { VendaResponseModel } from "../models/vendaResponse.model";
import { VendaRequestModel } from "../models/vendaRequest.model";

@Injectable({ providedIn: 'root' })
export class VendasService {
  private repository = inject(VendasRepository);

  listarVendas(): Observable<VendaResponseModel[]> {
    return this.repository.listarTodas();
  }

  buscarPorId(id: number): Observable<VendaResponseModel> {
    return this.repository.buscarPorId(id);
  }

  criarVenda(venda: VendaRequestModel): Observable<VendaResponseModel> {
    return this.repository.criar(venda);
  }
}
