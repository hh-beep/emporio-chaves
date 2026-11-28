# Comandos e passos - Deploy EC2 (Amigo 1: Nginx + Angular + proxy /api)

Projeto: Emporio das Chaves (PDV)
Responsavel (Amigo 1): Nginx + integracao web
Data de referencia: 2026-11-27

## 0. Pre-requisitos
- EC2 no ar, Security Group liberando porta 80 (e 443 se HTTPS).
- Backend rodando na EC2 em 127.0.0.1:8080 (responsabilidade do Amigo 2).
- Alinhar com Amigo 2: caminho /api/ e porta do backend (atualmente 8080, rotas na raiz).

## 1. Instalar o Nginx
```bash
sudo apt update
sudo apt install -y nginx
# ou, em AMIs Amazon Linux/RHEL:
# sudo dnf install -y nginx   # ou yum
sudo systemctl enable --now nginx
```

## 2. Aplicar a config do Nginx
```bash
# Copiar a config fornecida (ou a gerada em nginx/nginx-ec2.conf)
sudo cp nginx/nginx-ec2.conf /etc/nginx/conf.d/emporio.conf
# Remover default se necessario:
# sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

## 3. Gerar e publicar o build do Angular
```bash
cd ~/Desktop/emporio-chaves
npm ci
ng build --configuration production
sudo rm -rf /var/www/html/*
sudo cp -r dist/emporio-chaves/browser/* /var/www/html/
sudo chown -R www-data:www-data /var/www/html
sudo chmod -R 755 /var/www/html
```

## 4. Proxy /api/ -> backend (ja na config acima)
- Backend atual (sem context-path): `proxy_pass http://127.0.0.1:8080/;` (com barra -> strip de /api/).
- Quando o Amigo 2 ativar `server.servlet.context-path=/api`:
  - trocar para `proxy_pass http://127.0.0.1:8080;` (sem barra -> preserva /api/).
  - remover `pathRewrite` do `proxy.conf.json` (dev).
  - atualizar paths dos testes de integracao do back para /api/...
  - recarregar: `sudo systemctl reload nginx`.

## 5. Testar o fluxo integrado
```bash
# Angular servido pelo Nginx
curl -I http://IP_PUBLICO/
# Proxy /api
curl -i http://IP_PUBLICO/api/categorias
# Login
curl -i -X POST http://IP_PUBLICO/api/login \
  -H 'Content-Type: application/json' \
  -d '{"login":"admin","senha":"admin123"}'
```
No navegador: abrir IP publico, DevTools -> Network, fazer login e conferir URLs como http://IP_PUBLICO/api/... (sem localhost:8080, sem erro CORS).

## 6. Evidencias (fluxo completo com Docker, ambiente local)
```bash
cd ~/Desktop/emporio-chaves
cp .env.example .env
docker compose up --build -d
BASE_URL=http://localhost:8081 ./scripts/verificar-integracao.sh
# Evidencia salva em evidencias/integracao-<data>.txt
```

## 7. Melhorias de producao aplicadas no Nginx
- gzip (text/css/js/json/xml/svg) para reduzir tamanho de transferencia.
- Cache longo (1 ano, immutable) para assets com hash no nome (js/css/imagens/fontes).
- Headers de seguranca: X-Frame-Options, X-Content-Type-Options, Referrer-Policy, X-XSS-Protection.
- SPA fallback (try_files) e proxy /api/ com headers Host/X-Real-IP/X-Forwarded-*.

## 8. Notas importantes
- Nao expor Postgres (5555) nem backend (8080) publicamente; apenas 80 (e 443).
- Em container, 127.0.0.1 e o proprio container: se o backend estiver em outro host, troque 127.0.0.1:8080 pelo endereco correto.
- Context-path=/api e Security/JWT sao responsabilidade do Amigo 2; este documento cobre apenas Nginx + integracao.
- O backend NAO sera publicado para producao (funcao do Amigo 2). A config atual assume backend sem context-path (strip de /api/). Se o Amigo 2 ativar context-path=/api, ajustar conforme secao 4.
- Angular usa apiUrl: '/api' (same-origin) em src/enviroments/enviroments.ts e enviroments.prod.ts.
