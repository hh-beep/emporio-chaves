import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { LoginService } from '../service/login.service';

//  ~ Bloqueia o acesso a rotas conforme as roles permitidas em data.roles.
//  ~ Uso nas rotas: data: { roles: ['DONO'] }
export const roleGuard: CanActivateFn = (route) => {
  const loginService = inject(LoginService);
  const router = inject(Router);

  const allowed: string[] = (route.data?.['roles'] as string[]) ?? [];
  const user = loginService.usuarioLogado();

  if (user && (allowed.length === 0 || allowed.includes(user.perfil))) {
    return true;
  }

  router.navigate(['/error/403']);
  return false;
};
