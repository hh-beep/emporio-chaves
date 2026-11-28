# Relatório 01: Autenticação no front-end (integração do colega 3 + guards)

**Data:** 2026-11-28  |  **Branch:** `implement/nginx`  |  **Commits:** `6553f95` (auth do colega 3) + `79a0b71` + `c65c714` + `2a6cc01`

## O que foi feito
- Integrado (cherry-pick) o commit `auth: adiciona token, interceptor Bearer e ajusta url da api` do colega 3 (branch `feature/auth`), **preservando** as melhorias de `Integration/back-end` (nginx, docker, `/api` relativo, budgets 1.5MB).
- `loginResponseModel` agora inclui `token: string`.
- `LoginService`: `getToken()` e `estaLogado()` decodifica o JWT (exp) para verificar expiração.
- `authInterceptor` (funcional) registrado em `app.config.ts` via `withInterceptors`: adiciona `Authorization: Bearer <token>`; em 401 faz logout + redireciona para `/login`; em 403 redireciona para `/error/403`.
- `login.component.ts`: tratamento de erro usa `err?.error?.mensagem`.
- Novos guards: `authGuard` (bloqueia não autenticado) e `roleGuard` (bloqueia por `data.roles`).
- Rotas: `/sistema` protegido por `authGuard`; rotas `usuario/admin*` por `roleGuard` com `roles: ['DONO']`.
- Menu lateral: link "Usuarios (admin)" visível apenas para `DONO`.
- Página de erro: mensagem específica para 403 (acesso negado).
- **Correção importante:** mantido `apiUrl: '/api'` (relativo) em vez do IP absoluto introduzido pelo colega 3, para funcionar atrás do Nginx sem CORS e sem depender do IP.

## Por que foi feito
- O requisito de entrega inclui "Front: verificação de autenticação para acesso" (15 pts) e "Front: telas acessíveis só com permissão específica" (15 pts).
- O colega 3 já havia estruturado JWT/interceptor; integrar evita retrabalho e conflito de merge.
- O IP absoluto no `apiUrl` quebraria em produção (mudança de IP) e reintroduziria CORS; mantivemos o padrão relativo.

## Arquivos alterados
- `src/app/interceptor/auth.interceptor.ts` (novo)
- `src/app/guard/auth.guard.ts`, `src/app/guard/role.guard.ts` (novos)
- `src/app/app.config.ts` (registro do interceptor)
- `src/app/models/loginResponse.model.ts` (campo token)
- `src/app/service/login.service.ts` (getToken, estaLogado com exp)
- `src/app/view/login/login.component.ts` (tratamento de erro)
- `src/app/app.routes.ts` (guards aplicados)
- `src/app/view/sistema/shared/menu-bar/menu-bar.component.ts` (controle visual)
- `src/app/view/error/error.component.html` (mensagem 403)
- `src/enviroments/enviroments.ts`, `enviroments.prod.ts` (mantido /api)

## Como testar
- `ng build --configuration production` → OK.
- Sem login, acessar `/sistema/inicio` → redireciona para `/login`.
- Login com FUNCIONARIO e tentar `/sistema/usuario/admin` → redireciona para `/error/403`.
- Requisições HTTP carregam `Authorization: Bearer <token>` (ver DevTools Network) — **depende do backend retornar token no login**.

## Conceitos para eu saber explicar
- **Interceptor funcional (Angular 15+):** função que intercepta toda requisição HTTP; clona a request adicionando header e trata erros.
- **Guard funcional (CanActivateFn):** função que decide se uma rota pode ser ativada; retorna true/false ou redireciona.
- **JWT:** token com payload (base64) contendo `exp`; o front decodifica só para saber se expirou (não valida assinatura — isso é do back).
- **Controle visual vs controle de acesso:** esconder menu é UX; o guard é a barreira real. Os dois são necessários.

## Pendências / dependências de outros integrantes
- ⚠️ O backend atual (`feature/deploy-ec2`) **não** retorna `token` no login nem valida JWT. A parte do colega 3 (auth no back) ainda não está mergeada. Até lá, `getToken()` retorna `undefined` e `estaLogado()` retorna false → login redireciona mas guard bloqueia. **Pendência para o Amigo 2 (auth).**
- ⚠️ `server.servlet.context-path=/api` ainda não ativado no back; proxy faz strip de `/api/`. Ajustar quando o Amigo 2 ativar (ver relatório de deploy).
