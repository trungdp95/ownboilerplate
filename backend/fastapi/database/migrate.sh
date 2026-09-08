#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MIGRATIONS_DIR="$SCRIPT_DIR/migrations"
ENV_FILE="$SCRIPT_DIR/../.env"
DRY_RUN=false
[[ "${1:-}" == "--dry-run" ]] && DRY_RUN=true

if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source <(grep -E '^\s*[A-Za-z_][A-Za-z0-9_]*=' "$ENV_FILE" | sed 's/\r$//')
  set +a
fi

DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_DATABASE="${DB_DATABASE:-boilerplate}"
DB_USER="${DB_USER:-postgres}"
export PGPASSWORD="${DB_PASSWORD:-}"
PSQL=(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_DATABASE" -v ON_ERROR_STOP=1 -q)

echo "→ Target: $DB_USER@$DB_HOST:$DB_PORT/$DB_DATABASE"
if ! "${PSQL[@]}" -c '\q' 2>/dev/null; then
  echo "✗ Không kết nối được database. Kiểm tra .env / DB_*."
  exit 1
fi

"${PSQL[@]}" -c "CREATE TABLE IF NOT EXISTS schema_migrations (
  filename TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);" >/dev/null

shopt -s nullglob
FILES=("$MIGRATIONS_DIR"/*.sql)
shopt -u nullglob
if [[ ${#FILES[@]} -eq 0 ]]; then
  echo "✗ Không tìm thấy migration trong $MIGRATIONS_DIR"
  exit 1
fi

IFS=$'\n' FILES=($(sort <<<"${FILES[*]}")); unset IFS
APPLIED=0
for path in "${FILES[@]}"; do
  name="$(basename "$path")"
  already="$("${PSQL[@]}" -tA -c "SELECT 1 FROM schema_migrations WHERE filename = '$name';")"
  if [[ "$already" == "1" ]]; then
    echo "  ─ skip $name (đã chạy)"
  elif $DRY_RUN; then
    echo "  + would run $name"
  else
    echo "  + apply $name"
    "${PSQL[@]}" --single-transaction -f "$path" -c "INSERT INTO schema_migrations (filename) VALUES ('$name');"
    APPLIED=$((APPLIED + 1))
  fi
done

$DRY_RUN && echo "→ Dry-run xong." || echo "✓ Hoàn tất. Đã áp dụng $APPLIED migration mới."
