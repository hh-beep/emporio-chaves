import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { LoginService } from '../service/login.service';

//  ~ Bloqueia o acesso a rotas para usuarios nao autenticados.
//  ~ Se nao estiver logado, redireciona para a tela de login.
export const authGuard: CanActivateFn = () => {
  const loginService = inject(LoginService);
  const router = inject(Router);

  if (loginService.estaLogado()) {
    return true;
  }

  router.navigate(['/login']);
  return false;
};
