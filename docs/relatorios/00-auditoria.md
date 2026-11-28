# Relatório 00: Auditoria inicial (Amigo 1 — Nginx + Angular + integração web)

**Data:** 2026-11-28  |  **Branch:** `Integration/back-end`  |  **Repo:** `emporio-chaves`

## 1. O que já existe ✅

### Front-end (`emporio-chaves`)
- **Rotas** (`src/app/app.routes.ts`): Home, Contato, Catálogo, Serviços, Login, Sistema (children: inicio, itens, categorias, usuario/admin), Error 404, fallback `**`.
- **Login** (`src/app/view/login`): formulário reativo, consome `LoginService`, redireciona para `/sistema/inicio` em sucesso, mostra toast de erro.
- **LoginService** (`src/app/service/login.service.ts`): `login`, `logout`, `usuarioLogado`, `estaLogado`, persiste em `localStorage` (`loginUser`).
- **LoginRepository** (`src/app/repository/login.repository.ts`): `POST ${apiUrl}/login`.
- **apiUrl relativo**: `enviroments.ts` e `enviroments.prod.ts` já usam `apiUrl: '/api'` ✅ (resolve IP/CORS).
- **proxy.conf.json**: `/api` → `http://localhost:8080` com `pathRewrite` (strip de `/api`) — alinhado com backend atual (sem context-path).
- **Nginx**: `nginx/default.conf.template` (Docker, envsubst) e `nginx/nginx-ec2.conf` (EC2 estático) com SPA fallback, proxy `/api/`, gzip, cache, headers de segurança.
- **Docker**: `Dockerfile`, `docker-compose.yml`, `docker-compose.frontend.yml`, `.env*`.
- **Scripts/evidências**: `scripts/verificar-integracao.sh`, `docs/comandos-ec2.md`, `docs/testes-locais.md`, `evidencias/*.txt`.
- **Build de produção**: `ng build --configuration production` → OK (exit 0), bundle em `dist/emporio-chaves/browser`.
- **Controle visual por perfil**: menu-bar mostra ícone diferente para `FUNCIONARIO` vs demais (parcial).
- **Roteamento**: usa `withHashLocation()` (URLs com `#`), refresh não dá 404 mesmo sem `try_files`.

### Back-end (`emporio-back`, branch `feature/deploy-ec2`) — apenas leitura
- `LoginController` (`/login`, `@CrossOrigin` para `localhost:4200`): `POST /login` retorna `LoginResponseDTO { id, login, nome, perfil }`. **Sem JWT/token.**
- `Perfil` enum: `DONO`, `FUNCIONARIO`.
- `Usuario` entity com `perfil`, `ativo`.
- `DEPLOY.md`: backend em `127.0.0.1:8080`, **context path `/`** (rotas na raiz), CORS via env. Sem `server.servlet.context-path=/api`.
- **Não existe** SecurityConfig/JWT/`@PreAuthorize` em nenhuma branch.

## 2. O que falta ❌ (segundo o guia `Memoria.md`)

| Item do guia | Status | Observação |
|---|---|---|
| `AuthService` com `hasRole`, decodificação de token | ❌ | LoginService já cobre login/logout/estaLogado/usuário, mas não `hasRole`. Sem JWT no back, "role" = `perfil` vindo do login. |
| `AuthInterceptor` (Bearer, 401→logout+redirect, 403 mensagem) | ❌ | Não existe. Backend não valida token, então Bearer não tem efeito hoje; ainda assim estrutura o front para quando o Amigo 2 ativar JWT. |
| `AuthGuard` (bloqueia não autenticado) | ❌ | Não existe. Rotas `/sistema/*` estão abertas. |
| `RoleGuard` (bloqueia por `data: { roles }`) | ❌ | Não existe. |
| Página de "acesso negado" (403) | ❌ | Existe `ErrorComponent` para 404, mas não 403 dedicado. |
| Redirecionamento de rota desconhecida | ✅ | Já redireciona para `error/404`. |
| Roteamento compatível com `try_files` (PathLocation) | 🟡 | Hoje usa `withHashLocation()`. Funciona com `try_files`, mas o guia pede PathLocationStrategy para demonstrar o fallback. Decisão pendente. |
| `docs/relatorios/*` e `RELATORIO-GERAL.md` | ❌ | Pasta não existia. |
| Guia de deploy Nginx (relatório) | 🟡 | `docs/comandos-ec2.md` já cobre, mas falta relatório no formato da seção 8 do guia. |
| Roteiro de apresentação | ❌ | Não existe. |

## 3. Riscos e pendências de outros integrantes ⚠️

1. **Divergência crítica com `Memoria.md`:** o guia assume JWT (`Authorization: Bearer`) e `server.servlet.context-path=/api` feitos pelo Amigo 2. **No repo atual o backend não tem JWT nem context-path.** O front já foi desenhado para o estado atual (strip de `/api` no proxy, perfil vindo do login). Se o Amigo 2 ativar JWT/context-path depois, será preciso: trocar proxy para preservar `/api`, remover `pathRewrite`, atualizar interceptor para enviar Bearer, decodificar token. **Marcar como pendência para Amigo 2/Christina; não alterar backend.**
2. **CORS:** `@CrossOrigin(origins = "http://localhost:4200")` no back. Com `apiUrl` relativo atrás do Nginx, não há CORS em produção. Em dev (`ng serve`), o proxy evita CORS. OK.
3. **`withHashLocation` vs PathLocation:** decisão de design. Hash é mais simples e à prova de refresh; Path é o que o guia pede para exercitar `try_files`. Recomendação: manter hash (já funciona, menos risco) **ou** mudar para Path se o professor exigir demonstração do fallback. A definir com Henrique.
4. **Credenciais de teste:** precisam ser criadas no banco (1 DONO, 1 FUNCIONARIO). A migration/seed é do back (Amigo 2). Anotar no relatório geral.
5. **Deploy individual do Henrique (30 pts):** exige EC2 própria t3.small, Elastic IP, backend na 8080, Nginx na 80. Guia a ser seguido por ele (sem acesso daqui).

## 4. Plano de commits proposto (a ser aprovado)

Trabalhar na branch `feature/front-auth-nginx` (criar a partir de `Integration/back-end`), um commit por mudança lógica, projeto compilando a cada commit.

1. `docs(auditoria): adiciona relatorio 00 de auditoria inicial`
2. `feat(auth): cria AuthService com isLoggedIn, hasRole e logout`
3. `feat(auth): adiciona AuthInterceptor (Bearer, 401/403)`
4. `feat(rotas): adiciona AuthGuard para rotas autenticadas`
5. `feat(rotas): adiciona RoleGuard por data.roles`
6. `feat(rotas): aplica guards nas rotas de /sistema e adiciona rota de acesso negado`
7. `feat(ui): controla menus/botoes por perfil (DONO vs FUNCIONARIO)`
8. `fix(rotas): redireciona rota desconhecida e acesso negado`
9. `refactor(env): (se necessário) alinhar apiUrl/interceptor`
10. `docs(deploy): adiciona guia de configuração do Nginx (relatório)`
11. `docs(relatorio): adiciona RELATORIO-GERAL e roteiro de apresentação`
12. `chore(build): valida ng build de produção`

> Observação: o item 9 do guia (PathLocation) só entra se Henrique optar por remover `withHashLocation`. Decisão pendente (pergunta abaixo).

## 5. Perguntas para o Henrique

1. **JWT vs perfil simples:** o backend atual não emite JWT nem valida token. O front guarda o `perfil` vindo do login. Os guards/controle visual podem ser feitos com base nesse perfil (sem JWT). O interceptor pode ser preparado para Bearer (sem efeito até o Amigo 2 ativar JWT). Você quer que eu implemente assim, ou prefere esperar o Amigo 2 entregar JWT antes? (Recomendação: implementar já com perfil, preparando para JWT.)
2. **Hash vs Path location:** manter `withHashLocation()` (atual, refresh OK, mais simples) ou mudar para PathLocationStrategy para demonstrar `try_files` do Nginx (mais alinhado ao guia, mas exige garantir o fallback)? (Recomendação: manter hash, mas garantir `try_files` no Nginx de qualquer forma.)
3. **Branch:** criar `feature/front-auth-nginx` a partir de `Integration/back-end` e commitar localmente (você sobe depois), ou commitar direto na `Integration/back-end`?
4. **Config do Nginx do professor / distro da EC2 / versões:** você tem a config que o professor forneceu, a distro da EC2 e as versões do Angular/Node? (O guia pede para colar.) Sem isso, o relatório de deploy fica genérico (Ubuntu + Nginx).
5. **Credenciais de teste:** existe seed/migration no back com usuário admin? O script de evidência usa `admin`/`admin123`. Confirma que essas credenciais existem e têm perfil DONO? E há um FUNCIONARIO de teste?

## 6. Próximo passo

Aguardar aprovação do plano e respostas às perguntas antes de iniciar a Fase 2 (implementação). Nenhum código foi alterado nesta fase.
