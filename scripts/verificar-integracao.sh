#!/usr/bin/env bash
# Evidencia do fluxo: navegador -> Nginx -> backend -> Postgres.
# Uso: BASE_URL=http://localhost:8081 ./scripts/verificar-integracao.sh
set -uo pipefail

BASE_URL="${BASE_URL:-http://localhost:8081}"
DIRETORIO="evidencias"
ARQUIVO="$DIRETORIO/integracao-$(date +%Y%m%d-%H%M%S).txt"

mkdir -p "$DIRETORIO"

exec > >(tee "$ARQUIVO") 2>&1

echo "================================================================"
echo "TESTE DE INTEGRACAO - Angular servido pelo Nginx + proxy /api/"
echo "Data:  $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "URL:   $BASE_URL"
echo "================================================================"
echo

echo "--- 1) Angular servido pelo Nginx (cabeçalhos) -------------------"
curl -sS -D - -o /dev/null "$BASE_URL/" || true
echo

echo "--- 2) HTML do Angular (deve conter <app-root>) -----------------"
curl -sS "$BASE_URL/" | head -c 400 || true
echo
echo

echo "--- 3) Fallback SPA (rota interna direta) -----------------------"
curl -sS -o /dev/null -w 'GET /sistema/itens -> HTTP %{http_code}\n' "$BASE_URL/sistema/itens" || true
echo

echo "--- 4) Login atraves do proxy /api (admin/DONO) -----------------"
curl -sS -i -X POST "$BASE_URL/api/login" \
  -H 'Content-Type: application/json' \
  -d '{"login":"admin","senha":"admin123"}' || true
echo
echo

echo "--- 5) Login com senha errada (esperado 401) --------------------"
curl -sS -i -X POST "$BASE_URL/api/login" \
  -H 'Content-Type: application/json' \
  -d '{"login":"admin","senha":"senha-errada"}' || true
echo
echo

echo "--- 6) Rota protegida/consulta via proxy /api -------------------"
curl -sS -i "$BASE_URL/api/categorias" || true
echo
echo

echo "--- 7) Comparativo: chamada direta ao backend -------------------"
curl -sS -i -X POST "http://localhost:${BACKEND_PORT:-8080}/login" \
  -H 'Content-Type: application/json' \
  -d '{"login":"admin","senha":"admin123"}' || true
echo
echo "================================================================"
echo "Evidencia salva em: $ARQUIVO"
echo "================================================================"
