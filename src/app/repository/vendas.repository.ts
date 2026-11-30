import { inject, Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable } from "rxjs";
import { enviroment } from "../../enviroments/enviroments";
import { VendaResponseModel } from "../models/vendaResponse.model";
import { VendaRequestModel } from "../models/vendaRequest.model";

@Injectable({ providedIn: 'root' })
export class VendasRepository {
  private backendUrl = `${enviroment.apiUrl}/vendas`;
  private http = inject(HttpClient);

  listarTodas(): Observable<VendaResponseModel[]> {
    return this.http.get<VendaResponseModel[]>(this.backendUrl);
  }

  buscarPorId(id: number): Observable<VendaResponseModel> {
    return this.http.get<VendaResponseModel>(`${this.backendUrl}/${id}`);
  }

  criar(venda: VendaRequestModel): Observable<VendaResponseModel> {
    return this.http.post<VendaResponseModel>(this.backendUrl, venda);
  }
}
