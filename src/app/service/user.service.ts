import { inject, Injectable } from "@angular/core";
import { Router } from "@angular/router";
import { catchError, Observable, of } from "rxjs";
import { UserRepository } from "../repository/user.repository";
import { UserResponseModel } from "../models/userResponse.model";
import { UserUpdateModel } from "../models/userUpdate.model";
import { UserRequestModel } from "../models/userRequest.model";

@Injectable({ providedIn: "root" })
export class UserService {
  private repository = inject(UserRepository);
  private router = inject(Router);

  atualizarUsuario(idUser: number, userInfos: UserUpdateModel): Observable<UserResponseModel> {
    return this.repository.atualizar(idUser, userInfos);
  }

  listarTodosUsuarios(): Observable<UserResponseModel[]> {
    return this.repository.listarTodos();
  }

  excluirUsuario(idUser: number) {
    localStorage.removeItem("loginUser");
    return this.repository.excluir(idUser);
  }

  adicionarUser(userInfos: UserRequestModel): Observable<UserResponseModel> {
    return this.repository.adicionar(userInfos);
  }

  buscarPorId(idUser: number): Observable<UserResponseModel> {
    return this.repository.buscarPorId(idUser);
  }

  verificarUsuarioAtual(): Observable<UserResponseModel | null> {
    if (!localStorage.getItem("loginUser")) {
      this.logout();
      return of(null);
    }

    return this.repository.buscarMinhaConta().pipe(
      catchError(() => {
        this.logout();
        return of(null);
      })
    );
  }

  logout() {
    localStorage.removeItem("loginUser");
    this.router.navigate(["/login/"]);
  }
}