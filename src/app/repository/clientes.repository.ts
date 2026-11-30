import { inject, Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable } from "rxjs";
import { enviroment } from "../../enviroments/enviroments";
import { ClienteResponseModel } from "../models/clienteResponse.model";

@Injectable({ providedIn: 'root' })
export class ClientesRepository {
  private backendUrl = `${enviroment.apiUrl}/clientes`;
  private http = inject(HttpClient);

  listarTodos(): Observable<ClienteResponseModel[]> {
    return this.http.get<ClienteResponseModel[]>(this.backendUrl);
  }
}
