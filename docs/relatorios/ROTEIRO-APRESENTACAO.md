# Roteiro de Apresentação — Amigo 1 (Nginx + Angular + integração web)

## Resumo em 1 minuto
Sou o Amigo 1. Minha parte foi servir o Angular pelo Nginx e integrar com o backend via proxy reverso. Configurei o Nginx para servir o build do Angular, fazer fallback SPA (refresh sem 404) e encaminhar `/api/` ao backend em `127.0.0.1:8080`. No front, implementei autenticação com guard de rota, guard por role (DONO/FUNCIONARIO) e interceptor JWT, além de controle visual de menus por perfil. Tudo documentado e com commits pequenos.

## Diagrama do fluxo
```
Navegador → Nginx (:80) → [/ → build Angular] / [/api/ → 127.0.0.1:8080 → Spring Boot]
```

## Perguntas prováveis do professor
1. **Por que o apiUrl é relativo (`/api`)?** Para o navegador chamar o mesmo host que serviu o Angular; o Nginx faz o proxy. Evita CORS e não depende do IP.
2. **O que faz o `proxy_pass`?** Encaminha a requisição do Nginx para o backend. Com barra final, remove o prefixo `/api/`; sem barra, preserva (necessário quando o back usa context-path=/api).
3. **O que é um guard?** Função que decide se uma rota pode ser ativada; bloqueia não autenticados (AuthGuard) ou sem permissão (RoleGuard), redirecionando.
4. **Como o front sabe a role do usuário?** O login retorna o `perfil` (DONO/FUNCIONARIO), armazenado no localStorage; o guard compara com `data.roles`.
5. **Por que não precisa de CORS atrás do Nginx?** Porque front e API ficam na mesma origem (mesmo host/porta); o Nginx é o único que fala com o backend.
6. **O que acontece se o IP mudar?** Com apiUrl relativo, o front não depende do IP; só o CORS do back (APP_CORS_ALLOWED_ORIGINS) e o deploy precisam ser atualizados.
7. **Para que serve `try_files`?** Fallback para `index.html` em rotas internas do Angular, evitando 404 no refresh.
8. **O que o interceptor faz?** Adiciona `Authorization: Bearer <token>` e em 401 faz logout + redireciona ao login; em 403 redireciona para acesso negado.
9. **Por que Apache e Nginx não podem rodar juntos?** Ambos usam a porta 80; um deve ser desabilitado.
10. **Como comprovar que passou pelo Nginx?** `curl` no IP público + log em `/var/log/nginx/access.log`.

## Comandos que devo saber rodar/explicar
- `sudo nginx -t && sudo systemctl reload nginx`
- `ng build --configuration production`
- `curl -I http://<IP>/` e `curl -i http://<IP>/api/login`
- `sudo tail -f /var/log/nginx/access.log`
