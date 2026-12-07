#!/usr/bin/env bash
# Roda um arquivo .sql no Supabase de PRODUÇÃO (projeto único) pela API de
# gerenciamento, sem abrir o navegador. Uso: scripts/rodar-migration.sh <arquivo.sql>
# Token: variável SUPABASE_ACCESS_TOKEN ou o cofre do OpenBot. Nunca grave o token no repo.
set -euo pipefail

ARQ="${1:?Uso: $0 <arquivo.sql>}"
REF="wuumtgnieygsejlaseql"
COFRE="$HOME/Library/Application Support/OpenBot/agent-api-keys/.vault/agent-228c7301-d2bd-41e7-a06c-fedefaa4d5da/SUPABASE_ACCESS_TOKEN"
TOKEN="${SUPABASE_ACCESS_TOKEN:-$(cat "$COFRE" 2>/dev/null || true)}"
[ -n "$TOKEN" ] || { echo "Sem SUPABASE_ACCESS_TOKEN" >&2; exit 1; }

CORPO="$(python3 -c 'import json,sys; print(json.dumps({"query": open(sys.argv[1]).read()}))' "$ARQ")"
curl -sS -w '\nHTTP %{http_code}\n' -X POST "https://api.supabase.com/v1/projects/$REF/database/query" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "$CORPO"
