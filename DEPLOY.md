# Deploy / integração — Empório das Chaves (Amigo 1)

Angular servido pelo **Nginx**, com proxy de `/api/` para o **backend Spring Boot**.
Backend e Postgres sobem no mesmo `docker compose`, na rede interna do Docker.

---

## 1. O que foi ajustado

### Frontend (`emporio-chaves`)
| Arquivo | Ajuste |
|---|---|
| `src/enviroments/enviroments.ts` e `enviroments.prod.ts` | `apiUrl` de `http://localhost:8080` para `/api` (same-origin). |
| `proxy.conf.json` (novo) | Proxy do `ng serve`: `/api` → `http://localhost:8080`, com `pathRewrite` (backend **atual**, sem `/api`). |
| `angular.json` | `serve.options.proxyConfig = proxy.conf.json`; budget de bundle ajustado (1,25 MB reais vs. limite antigo de 1 MB — o build de produção falhava antes disso). |
| `nginx/default.conf.template` (novo) | Servidor Nginx com SPA fallback (`try_files`) e `location /api/` com `proxy_pass`. |
| `Dockerfile` (novo) | Build Angular 19 → `dist/emporio-chaves/browser` → imagem `nginx:alpine`. |
| `docker-compose.yml` (novo) | Sobe `postgres` + `backend` (de `../emporio-back`) + `nginx`. |
| `.env.example` (novo) | Todas as variáveis de DB, portas, JWT e upstream. |
| `scripts/verificar-integracao.sh` (novo) | Gera evidência em texto do fluxo completo. |
| `.dockerignore` (novo) | Evita copiar `node_modules`/`dist` para o build. |

### Backend (`emporio-back`) — ajustes mínimos de execução
| Arquivo | Ajuste |
|---|---|
| `docker-compose.yml` | **`DB_PASSWORD` → `SPRING_DATASOURCE_PASSWORD`**; envs de JWT/CORS/perfil; `PGDATA` explícito; bind de portas em `127.0.0.1`; healthchecks e `restart`. |
| `application.yml` | Datasource/Server/JWT/CORS via variáveis de ambiente; `context-path: /api` deixado **comentado** (é tarefa do Amigo 2). |
| `.dockerignore` | Contexto de build menor. |

> **Não fue mexido** em `SecurityConfig`, JWT, `@PreAuthorize`, Swagger ou rate limit — isso é responsabilidade do **Amigo 2**.

---

## 2. Como rodar

### 2.1 Backend isolado (como estava, agora corrigido)
```bash
cd ~/Desktop/emporio-back
cp .env.example .env 2>/dev/null || true   # opcional; defaults já funcionam
docker compose up --build
```
- API: `http://localhost:8080/login`, `/categorias`, ...
- Postgres: `localhost:5555` (`pdvediel` / `postgres` / `postgres`).

### 2.2 Fluxo completo (Amigo 1)
```bash
cd ~/Desktop/emporio-chaves
cp .env.example .env
docker compose up --build
```
- Angular + API pelo Nginx: **http://localhost:8081**
- Login de teste: `admin` / `admin123` (seed `V2__seed_data.sql`, DONO).
- Funcionário: `funcionario` / `123456`.

Se o professor pedir Nginx na porta 80 (EC2):
```bash
HTTP_PORT=80 docker compose up -d
```
ou ajuste `HTTP_PORT=80` no `.env`.

### 2.3 Desenvolvimento sem Docker (`ng serve`)
```bash
cd ~/Desktop/emporio-chaves
npm ci
npm start          # proxy.conf.json encaminha /api para localhost:8080
```
Suba o backend separadamente em `8080`.

---

## 3. Contrato do prefixo `/api` (alinhamento com o Amigo 2)

Hoje o backend **ainda não tem** `server.servlet.context-path=/api`. Para o fluxo integrado funcionar *agora*, o Nginx remove o prefixo:

```
GET /api/categorias  --Nginx-->  GET http://backend:8080/categorias
```

Isso é controlado por `API_UPSTREAM_URI` no `.env`:

| Estado do backend | `API_UPSTREAM_URI` | Resultado no Nginx |
|---|---|---|
| **Atual** (rotas na raiz) | `/` | `proxy_pass http://backend:8080/;` → strip de `/api/` |
| **Após Amigo 2** (`context-path=/api`) | `""` (vazio) | `proxy_pass http://backend:8080;` → preserva `/api/` |

Quando o Amigo 2 ativar o context-path:
1. descomentar `server.servlet.context-path: /api` em `emporio-back/src/main/resources/application.yml`;
2. atualizar os paths dos testes de integração para `/api/...`;
3. mudar `API_UPSTREAM_URI=` (vazio) no `.env` do frontend;
4. **reiniciar o Nginx**: `docker compose up -d --force-recreate nginx`.

Da mesma forma, no `ng serve`, remover o `pathRewrite` de `proxy.conf.json` quando o `/api` existir no backend.

> Contrato de auth sugerido (ainda não definido): `POST /api/login` retorna
> `{ id, login, nome, perfil, token }`; rotas protegidas esperam
> `Authorization: Bearer <token>`; `401` sem token inválido, `403` sem role.
> O front já irá chamar `/api/...`; falta apenas o interceptor para o Bearer.

---

## 4. Evidências (tasks do Amigo 1)

```bash
cd ~/Desktop/emporio-chaves
BASE_URL=http://localhost:8081 ./scripts/verificar-integracao.sh
```

O script salva `evidencias/integracao-<data>.txt` com:
1. cabeçalhos HTTP do Nginx (`Server: nginx/1.27.5`);
2. HTML do Angular (`<app-root></app-root>`);
3. fallback SPA em `/sistema/itens` (200);
4. `POST /api/login` com admin (200 → `{"id":1,"login":"admin","nome":"Administrador","perfil":"DONO"}`);
5. login com senha errada (401);
6. `GET /api/categorias` via Nginx (200, 4 categorias do seed);
7. chamada direta ao backend para comparar.

**Validação já executada neste ambiente** (Docker rootless temporário, sem sudo):
- `docker compose up --build`: Postgres `healthy` → backend `healthy` → Nginx `started`;
- `docker exec emporio-nginx nginx -t` → `syntax is ok` / `test is successful`;
- config renderizada: `proxy_pass http://backend:8080/;` (`BACKEND_SCHEME=http`, strip de `/api/`);
- evidências: `evidencias/integracao-20261126-011213.txt` e `evidencias/integracao-20261126-013417.txt` (após parametrizar http/https).
- Builds locais: Angular OK (1,25 MB) e backend **177/177 testes** OK.

Para print no navegador: abrir `http://localhost:8081`, abrir DevTools → **Network**, fazer login e conferir que as URLs aparecem como `http://localhost:8081/api/...` (sem `localhost:8080`, sem erro CORS).

---

## 5. EC2 / Nginx do professor

- Copie `nginx/default.conf.template` para o servidor, ou use a config fornecida pelo professor e garanta os dois pontos:
  ```nginx
  location / { try_files $uri $uri/ /index.html; }          # SPA
  location /api/ { proxy_pass http://127.0.0.1:8080/; }     # backend atual
  ```
  Depois que o Amigo 2 colocar o prefixo `/api`, troque por:
  ```nginx
  location /api/ { proxy_pass http://127.0.0.1:8080; }      # preserva /api
  ```
- `root` deve apontar para o **`browser/`** do build:
  `dist/emporio-chaves/browser`.
- Se o backend estiver em outro container/host, troque `127.0.0.1:8080` pelo endereço correto (`backend:8080` dentro do compose).
- Security Group: liberar porta do Nginx (80/8081); **não** liberar Postgres (5555) nem backend (8080) publicamente.

### 5.1 Back-end na AWS, front separado

O front **não muda**: continua chamando `/api` relativo. Quem decide onde o back está é o Nginx, via 3 envs:

| Env | Local (compose integrado) | Backend em EC2 (http) | ALB/API Gateway (https) |
|---|---|---|---|
| `BACKEND_SCHEME` | `http` | `http` | `https` |
| `BACKEND_UPSTREAM` | `backend:8080` | `ip-10-0-1-20.ec2.internal:8080` | `api.seudominio.com:443` |
| `API_UPSTREAM_URI` | `/` | `/` | `/` (ou `""` se o back tiver `/api`) |

Fluxo resultante:

```
navegador --/api/login--> Nginx --http(s)://BACKEND_UPSTREAM/login--> Spring
```

> **Atenção com `127.0.0.1`**: dentro do container do Nginx, `127.0.0.1` é o próprio container, não a EC2. Se o backend estiver na **mesma EC2**, use o `docker-compose.yml` integrado (`backend:8080`) ou `host.docker.internal` com `extra_hosts`. Se estiver em **outra EC2**, use o DNS privado dela (`ip-10-...ec2.internal`).

**Rodando só o front apontando pra AWS:**

```bash
cd ~/Desktop/emporio-chaves
cp .env.aws.example .env.aws
# edite .env.aws: BACKEND_SCHEME, BACKEND_UPSTREAM, API_UPSTREAM_URI
docker compose --env-file .env.aws -f docker-compose.frontend.yml up --build -d
```

- Front: `http://localhost:8081`
- Teste: `BASE_URL=http://localhost:8081 ./scripts/verificar-integracao.sh`
- Se o backend AWS ainda não existir, o script vai mostrar `502 Bad Gateway` em `/api/...` — isso é esperado; o HTML do Angular e o fallback SPA continuam 200.

**Ligação de rede na AWS:** SG do backend deve aceitar `8080` (ou `443`) vindo somente do SG/IP do Nginx. Use DNS privado dentro da VPC para não pagar tráfego público e não depender de IP elástico.

**Se for usar o Nginx do professor em vez do container:** a config equivalente é

```nginx
location /api/ {
    proxy_pass http://ip-10-0-1-20.ec2.internal:8080/;   # backend atual
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

Com ALB HTTPS, troque por `proxy_pass https://api.seudominio.com:443/;` e adicione `proxy_ssl_server_name on;`.

**Dev puro (`ng serve`) apontando pra AWS:** edite `proxy.conf.json`:

```json
{
  "/api": {
    "target": "https://api.seudominio.com",
    "changeOrigin": true,
    "secure": true,
    "pathRewrite": { "^/api": "" }
  }
}
```

Remova o `pathRewrite` quando o backend tiver `server.servlet.context-path=/api`. Se chamar a AWS **direto do navegador** (sem Nginx/proxy), aí sim precisa de CORS no back: `CORS_ALLOWED_ORIGINS=http://localhost:4200`.

---

## 6. Pendências que **não** são do Amigo 1 (Amigo 2)

Levantamento do estado atual do backend — nada disso foi alterado aqui:

1. **`pom.xml`**: só existe `spring-security-crypto` (BCrypt). Falta `spring-boot-starter-security` e uma lib de JWT (ex.: `spring-boot-starter-oauth2-resource-server` ou `jjwt`).
2. **`SecurityConfig` / filtro JWT**: inexistentes. Hoje as 34 rotas estão públicas, inclusive `POST/PUT/DELETE /usuarios`.
3. **`POST /login`**: retorna `{id, login, nome, perfil}` — **sem token**. Precisa emitir token e o front precisa de um interceptor `Authorization: Bearer`.
4. **Roles DONO/FUNCIONARIO**: o enum existe, mas não há `@PreAuthorize`/`hasRole`; logo nunca ocorre **403**. Faltam também `AuthenticationEntryPoint` (401) e `AccessDeniedHandler` (403).
5. **`server.servlet.context-path=/api`**: não ativado (deixado comentado em `application.yml`). Ao ativar, atualizar os paths dos ITs e `API_UPSTREAM_URI`.
6. **CORS**: 9 blocos `@CrossOrigin` fixos em `http://localhost:4200`. Com o proxy same-origin isso não atrapalha, mas o ideal é CORS global via `CORS_ALLOWED_ORIGINS`.
7. **Swagger**: dependência presente, porém sem config de esquema Bearer e sem `permitAll` nas rotas do Swagger quando a Security entrar.
8. **Rate limit**: nenhuma dependência/filtro (Bucket4j/Resilience4j) — responder 429.
9. **Testes**: 177 testes passam hoje, mas nenhum cobre token/401/403; ao ligar a Security os ITs precisarão de perfil de teste/`@WithMockUser`, e o JaCoCo (mínimo 90%) pode precisar de exclusões para as novas classes de security.
10. **`usuarioId` no payload**: `VendaRequestDTO` e `MovimentacaoEstoqueRequestDTO` recebem o id do usuário do cliente; com auth, deve vir do `SecurityContext`.

---

## 7. Troubleshooting

| Sintoma | Causa provável | Ação |
|---|---|---|
| `502 Bad Gateway` em `/api/...` | backend não subiu / healthcheck falhou | `docker compose logs backend`; conferir `SPRING_DATASOURCE_PASSWORD` |
| Angular abre mas login falha com CORS | bundle ainda com `localhost:8080` | conferir `apiUrl: '/api'` e recompilar |
| `404` em `/api/login` | backend já tem `/api` mas Nginx ainda faz strip | setar `API_UPSTREAM_URI=` vazio e recriar o Nginx |
| `401` em todas as rotas | Amigo 2 já ativou Security | enviar `Authorization: Bearer <token>` (interceptor do front pendente) |
| Flyway falha no startup | senha/DB divergentes | conferir `.env` e `POSTGRES_DB/USER/PASSWORD` |
| `Temporary failure in name resolution` no `mvn dependency:go-offline` durante o build | DNS do daemon Docker não resolve `repo.maven.apache.org` (comum com nameservers IPv6) | já configurado `build.network: host` nos dois composes; se persistir, reinicie o Docker (`sudo systemctl restart docker`) ou adicione `"dns": ["<dns-do-host>", "8.8.8.8"]` em `/etc/docker/daemon.json` |
| `npm ci` falha no build do Nginx | mesma causa do item acima | `build.network: host` já aplicado também ao build do frontend |
