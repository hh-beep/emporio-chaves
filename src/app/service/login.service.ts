import { inject, Injectable } from "@angular/core";
import { LoginRepository } from "../repository/login.repository";
import { LoginRequestModel } from "../models/loginRequest.model";
import { Observable, tap } from "rxjs";
import { loginResponseModel } from "../models/loginResponse.model";



//  ~ OBS: o user logado ainda estamos aplicando via LocalStorage, mas a criação, busca e CRUD de usuario se dá através do backend
@Injectable({  providedIn: "root"  })
export class LoginService {

  private repository = inject(  LoginRepository  );



  //  [POST]
  login(  request: LoginRequestModel  ): Observable<loginResponseModel> {
    //  ~ O .pipe serve pra gnt poder atribuir novos operadores em Observables, pra processar a response antes de dar um .subscribe
    return this.repository.login(  request  ).pipe(
      //  ~ O tap serve, junto com o pipe, pra poder atribuir/executar comandos dentro do pipe, para que execute medotos sem alterar dados do que sera a response;
      tap(  resp => this.salvarSessao(resp))        //  ~ Por exemplo, este tap() serve para alocarmos no localStorage o user;
    );
  }




  //  ~ Methodos da classe
  private salvarSessao(  user: loginResponseModel  ) {
    localStorage.setItem('loginUser', JSON.stringify(  user  ));
  }


  logout(): void {
    localStorage.removeItem('loginUser');
  }


  usuarioLogado(): loginResponseModel | null {
    const raw = localStorage.getItem('loginUser');
    return raw ? JSON.parse(raw) : null;
  }

  getToken(): string | null {
    return this.usuarioLogado()?.token ?? null;
  }

  estaLogado(): boolean {
    const token = this.getToken();
    if (!token) {
      return false;
    }

    const payload = token.split('.')[1];
    if (!payload) {
      return false;
    }

    try {
      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
      const preenchido = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
      const bytes = Uint8Array.from(atob(preenchido), caractere => caractere.charCodeAt(0));
      const dados = JSON.parse(new TextDecoder().decode(bytes)) as { exp?: number };
      return dados.exp !== undefined && dados.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }
}
