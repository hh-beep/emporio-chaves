# Relatório Geral — Empório das Chaves (Front/Nginx — Amigo 1)

**Atualizado em:** 2026-11-28  |  **Branch:** `implement/nginx`

## Status dos requisitos

| Critério | Pontos | Status |
|---|---|---|
| Rotas autorizadas por role | 15 | 🟡 Backend (Amigo 2) |
| Front: verificação de autenticação para acesso | 15 | ✅ AuthGuard + interceptor + redirect |
| Autorização com JWT no backend | 15 | ⚠️ Bloqueado por Amigo 2 (backend sem JWT) |
| Front: telas acessíveis só com permissão específica | 15 | ✅ RoleGuard + controle visual no menu |
| Deploy individual na AWS | 30 | 🟡 Guia pronto; execução pelo Henrique |
| Uso correto do GitHub | 10 | ✅ Commits pequenos e descritivos |

## Checklist de entrega
- [ ] Repositório público
- [ ] ZIP do projeto (backend + frontend)
- [ ] Projeto na AWS (t3.small rodando)
- [ ] PDF com link do projeto na nuvem
- [ ] ≥2 credenciais de teste (1 DONO, 1 FUNCIONARIO)
- [ ] Todos com commits relevantes

## Índice de relatórios
- `00-auditoria.md` — estado inicial e plano.
- `01-auth-front.md` — autenticação no front (guards, interceptor, controle visual).
- `02-nginx-deploy.md` — Nginx + deploy na EC2.
- `ROTEIRO-APRESENTACAO.md` — roteiro para a apresentação.

## Pendências / bloqueios
- ⚠️ Backend (Amigo 2) ainda sem JWT e sem `context-path=/api`. Front preparado; ajustar proxy/interceptor quando ativar.
- ⚠️ Credenciais de teste dependem de seed/migration do back (Amigo 2).
- ⚠️ Deploy individual do Henrique (executar guia).
