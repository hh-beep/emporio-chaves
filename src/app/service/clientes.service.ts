import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { ClientesRepository } from "../repository/clientes.repository";
import { ClienteResponseModel } from "../models/clienteResponse.model";

@Injectable({ providedIn: 'root' })
export class ClientesService {
  private repository = inject(ClientesRepository);

  listarClientes(): Observable<ClienteResponseModel[]> {
    return this.repository.listarTodos();
  }
}
