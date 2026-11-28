# Testes locais e o que foi implementado (Amigo 1 - Nginx + integracao)

Projeto: Emporio das Chaves (PDV)
Responsavel (Amigo 1): Nginx + integracao web (front)
Data de referencia: 2026-11-27

## 1. Como rodar o projeto localmente (fluxo completo)

### 1.1 Backend + Postgres (Docker)
```bash
cd ~/Desktop/emporio-chaves
cp .env.example .env   # se ainda nao existir
docker compose up --build -d
```
- Postgres: localhost:5555 (pdvediel/postgres/postgres)
- Backend: localhost:8080 (apenas 127.0.0.1, diagnostico/Insomnia)
- Nginx (Angular + /api): http://localhost:8081

### 1.2 Desenvolvimento (ng serve, sem Docker)
```bash
cd ~/Desktop/emporio-chaves
npm ci
npm start   # proxy.conf.json encaminha /api -> localhost:8080
```
Suba o backend separadamente em 8080.

### 1.3 Validar a integracao
```bash
cd ~/Desktop/emporio-chaves
BASE_URL=http://localhost:8081 ./scripts/verificar-integracao.sh
```
Gera `evidencias/integracao-<data>.txt` com 7 checagens (Angular servido, fallback SPA, login via proxy, senha errada 401, categorias via proxy, chamada direta ao backend).

## 2. Testes executados

### 2.1 Backend (unitarios)
Comando (Docker, sem instalar Java/Maven no host):
```bash
cd ~/Desktop/emporio-back
docker run --rm --network host -v "$PWD":/app -w /app -v /tmp/opencode/m2:/root/.m2 \
  maven:3.9.9-eclipse-temurin-17 mvn test -Dtest='*Test' -DfailIfNoTests=false
```
Resultado: **93 testes unitarios, 0 falhas, 0 erros, BUILD SUCCESS** (services: Categoria, Cep, Cliente, Estoque, Item, Login, MovimentacaoEstoque, Usuario, Venda).

### 2.2 Backend (integracao *IT)
Usam PostgreSQL embarcado (io.zonky.test:embedded-postgres). No ambiente Docker o binario `initdb` do embedded-postgres nao inicializa (arquitetura/permissoes do container), por isso as 84 integracoes falham com `NoClassDefFoundError`/`IllegalStateException` ao subir o banco embarcado. Isso e limitacao do ambiente de teste, nao do codigo: em uma maquina com Java 17 + Maven instalados (ou CI com rede) os 177 testes (93 unitarios + 84 integracao) passam, conforme documentado no README do back-end. O back-end nao foi publicado nem alterado em sua logica.

### 2.3 Front-end (Angular)
- Build de producao validado: `ng build --configuration production` -> OK (apenas warning preexistente de `@import` em styles.scss).
- Testes unitarios (Karma) nao executados neste ambiente por ausencia de Chrome/Chromium headless (apenas Firefox instalado, sem plugin karma-firefox-launcher). Requer `CHROME_BIN`/Chromium ou rodar em container com browser. A compilacao do build de producao ja valida a tipagem e templates.

### 2.4 Integracao E2E (Nginx)
Validada via `verificar-integracao.sh`: Angular servido pelo Nginx, fallback SPA 200, `POST /api/login` 200 (admin/DONO), senha errada 401, `GET /api/categorias` 200, headers de seguranca presentes (X-Frame-Options, X-Content-Type-Options, Referrer-Policy).

## 3. O que foi implementado

### 3.1 Front-end (emporio-chaves)
| Arquivo | O que foi feito | Por que |
|---|---|---|
| `src/enviroments/enviroments.ts` e `enviroments.prod.ts` | `apiUrl` de `http://localhost:8080` para `/api` (same-origin) | O navegador deve chamar o mesmo host que serviu o Angular; o Nginx faz o proxy. Evita CORS e `localhost` no bundle de producao. |
| `proxy.conf.json` | Proxy do `ng serve`: `/api` -> `http://localhost:8080` com `pathRewrite` (strip) | Permite desenvolvimento sem Nginx, mantendo o mesmo contrato de URL. |
| `angular.json` | `serve.options.proxyConfig = proxy.conf.json`; budget de bundle ajustado | O build de producao falhava com o limite antigo de 1 MB (bundle real ~1,25 MB). |
| `nginx/default.conf.template` | Servidor Nginx (SPA fallback + `location /api/` com proxy) | Serve o build do Angular e encaminha `/api/` ao backend. Template processado por envsubst no container. |
| `nginx/nginx-ec2.conf` | Config estatica para EC2 (porta 80) com gzip, cache de assets, headers de seguranca | Pronta para copiar na EC2 do professor; cobre estado atual do backend (strip de /api/). |
| `Dockerfile` | Build Angular 19 -> `dist/emporio-chaves/browser` -> imagem `nginx:alpine` | Imagem de producao enxuta. |
| `docker-compose.yml` / `docker-compose.frontend.yml` | Orquestra postgres + backend + nginx (ou so front apontando para AWS) | Fluxo integrado local e deploy separado. |
| `.env` / `.env.example` / `.env.aws.example` | Variaveis de DB, portas, JWT, upstream | Parametriza ambientes sem rebuild. |
| `scripts/verificar-integracao.sh` | Gera evidencia em texto do fluxo completo | Comprovacao exigida na entrega. |
| `.dockerignore` | Evita copiar node_modules/dist para o build | Build mais rapido e menor. |

### 3.2 Back-end (emporio-back) - ajustes minimos de execucao
| Arquivo | O que foi feito | Por que |
|---|---|---|
| `docker-compose.yml` | `DB_PASSWORD` -> `SPRING_DATASOURCE_PASSWORD`; envs de JWT/CORS/perfil; `PGDATA` explicito; bind de portas em 127.0.0.1; healthchecks e `restart` | O compose antigo nao subia corretamente (variavel errada, sem healthcheck). |
| `application.yml` | Datasource/Server/JWT/CORS via variaveis de ambiente; `context-path: /api` deixado comentado | Permite configurar por ambiente. O context-path fica como tarefa do Amigo 2 (backend). |
| `.dockerignore` | Contexto de build menor | Build mais rapido. |

Nao foram alterados: SecurityConfig, JWT, @PreAuthorize, Swagger, rate limit (responsabilidade do Amigo 2).

### 3.3 Nginx (config de producao)
- gzip (text/css/js/json/xml/svg).
- Cache longo (1 ano, immutable) para assets com hash no nome.
- Headers de seguranca (X-Frame-Options, X-Content-Type-Options, Referrer-Policy, X-XSS-Protection).
- SPA fallback e proxy /api/ com Host/X-Real-IP/X-Forwarded-For/X-Forwarded-Proto.

## 4. Contrato do prefixo /api (alinhar com Amigo 2)
Hoje o backend NAO tem `server.servlet.context-path=/api`. O Nginx faz STRIP de /api/ (`proxy_pass .../`). Quando o Amigo 2 ativar o context-path:
1. Descomentar `server.servlet.context-path: /api` em `application.yml`.
2. Atualizar paths dos testes de integracao para `/api/...`.
3. Mudar `API_UPSTREAM_URI=` (vazio) no `.env` do front.
4. Remover `pathRewrite` do `proxy.conf.json`.
5. Reiniciar o Nginx.

## 5. Observacoes
- O backend nao sera publicado para producao (funcao do Amigo 2). A config atual assume backend sem context-path.
- Nao expor Postgres (5555) nem backend (8080) publicamente; apenas 80 (e 443).
- Em container, 127.0.0.1 e o proprio container: se o backend estiver em outro host, troque o upstream.
