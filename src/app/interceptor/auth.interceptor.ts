import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError } from 'rxjs';
import { LoginService } from '../service/login.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const loginService = inject(LoginService);
  const router = inject(Router);

  // deixa o login tratando o próprio 401 de credenciais inválidas
  if (req.url.includes('/login')) {
    return next(req);
  }

  const token = loginService.getToken();
  const requisicao = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(requisicao).pipe(
    catchError(err => {
      if (err.status === 401) {
        loginService.logout();
        router.navigate(['/login']);
      } else if (err.status === 403) {
        router.navigate(['/error/403']);
      }
      throw err;
    })
  );
};
