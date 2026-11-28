# Relatório 02: Nginx + deploy (guia para executar na EC2)

**Data:** 2026-11-28  |  **Branch:** `implement/nginx`  |  **Commits:** `f20dc0e`

## O que foi feito
- Config de produção do Nginx para EC2 em `nginx/nginx-ec2.conf` (porta 80, gzip, cache de assets, headers de segurança, SPA fallback, proxy `/api/`).
- Config de container em `nginx/default.conf.template` (envsubst) com as mesmas melhorias.
- Documentação em `docs/comandos-ec2.md` e `docs/testes-locais.md`.

## Comandos prontos (executar via SSH)

### 1. Parar/desabilitar Apache (conflita na porta 80)
```bash
sudo systemctl stop apache2 2>/dev/null; sudo systemctl disable apache2 2>/dev/null
# ou, em Amazon Linux:
# sudo systemctl stop httpd; sudo systemctl disable httpd
```

### 2. Instalar Nginx
```bash
sudo apt update && sudo apt install -y nginx   # Ubuntu/Debian
# sudo dnf install -y nginx                    # Amazon Linux/RHEL
sudo systemctl enable --now nginx
```

### 3. Aplicar a config
```bash
sudo cp nginx/nginx-ec2.conf /etc/nginx/conf.d/emporio.conf
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

### 4. Build e publicação do Angular
```bash
cd ~/Desktop/emporio-chaves
npm ci
ng build --configuration production
sudo rm -rf /var/www/html/*
sudo cp -r dist/emporio-chaves/browser/* /var/www/html/
sudo chown -R www-data:www-data /var/www/html
sudo chmod -R 755 /var/www/html
```

### 5. Proxy /api/ -> backend
- Backend atual (sem context-path): `proxy_pass http://127.0.0.1:8080/;` (barra final → strip de `/api/`).
- Quando o Amigo 2 ativar `server.servlet.context-path=/api`: trocar para `proxy_pass http://127.0.0.1:8080;` (sem barra → preserva `/api/`), remover `pathRewrite` do `proxy.conf.json`, recarregar nginx.

### 6. Testes de comprovação
```bash
curl -I http://<IP>/                      # 200 (Angular via Nginx)
curl -i http://<IP>/sistema/itens         # 200 (fallback SPA, sem 404)
curl -i http://<IP>/api/categorias         # resposta do backend
curl -i -X POST http://<IP>/api/login -H 'Content-Type: application/json' \
  -d '{"login":"admin","senha":"admin123"}'  # 200 + token
curl -i http://<IP>/api/vendas            # 401 sem token
sudo tail -f /var/log/nginx/access.log     # requisição passando pelo Nginx
```

### 7. Checklist de prints para a entrega
- [ ] `curl -I /` retornando 200 com headers de segurança (X-Frame-Options, X-Content-Type-Options).
- [ ] `curl /api/login` retornando token.
- [ ] Rota protegida sem token → 401; com token → 200.
- [ ] Refresh em `/sistema/itens` sem 404.
- [ ] `sudo nginx -t` OK e `systemctl status nginx` active.
- [ ] Log do Nginx mostrando a requisição passando.

## Conceitos para eu saber explicar
- **Proxy reverso:** Nginx recebe a requisição do navegador e a repassa ao backend; o navegador só fala com o Nginx (mesma origem → sem CORS).
- **`try_files $uri $uri/ /index.html`:** se o arquivo não existir, serve o `index.html` do Angular, que roteia no cliente (SPA).
- **`proxy_pass` com/sem barra final:** com barra, o prefixo `/api/` é removido antes de chegar ao back; sem barra, é preservado. Como o back usa (ou usará) `context-path=/api`, o prefixo deve ser preservado.
- **Headers X-Real-IP/X-Forwarded-For:** informam ao back o IP real do cliente (atrás do proxy).

## Pendências
- ⚠️ Apache e Nginx não podem usar a porta 80 ao mesmo tempo — parar o Apache antes.
- ⚠️ IP público pode mudar ao pausar a EC2; usar Elastic IP ou atualizar CORS/apiUrl (com apiUrl relativo, o front não depende do IP).
- ⚠️ Deploy individual do Henrique (30 pts): EC2 própria t3.small, backend na 8080, Nginx na 80, Security Group 22/80, Elastic IP recomendado, ≥2 credenciais de teste (1 DONO, 1 FUNCIONARIO).
