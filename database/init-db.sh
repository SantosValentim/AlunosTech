#!/bin/bash
set -e

SERVER="${MSSQL_HOST:-sqlserver}"
SA_PASSWORD="${MSSQL_SA_PASSWORD:-AlunosTech@2026!}"
SQLCMD="/opt/mssql-tools18/bin/sqlcmd"
[ -x "$SQLCMD" ] || SQLCMD="/opt/mssql-tools/bin/sqlcmd"

echo "==> Aguardando SQL Server em $SERVER ..."
for i in $(seq 1 60); do
  if $SQLCMD -S "$SERVER" -U sa -P "$SA_PASSWORD" -C -Q "SELECT 1" &>/dev/null; then
    echo "==> SQL Server pronto (tentativa $i)."
    break
  fi
  [ "$i" -eq 60 ] && { echo "ERRO: SQL Server não respondeu."; exit 1; }
  sleep 2
done

SCRIPTS_DIR="${SCRIPTS_DIR:-/scripts}"
for f in 01_CreateDatabase.sql 02_Indexes.sql 03_Views.sql 04_Procedures.sql 05_Functions_Triggers.sql 06_Seed.sql; do
  path="$SCRIPTS_DIR/$f"
  if [ -f "$path" ]; then
    echo "==> Executando $f ..."
    $SQLCMD -S "$SERVER" -U sa -P "$SA_PASSWORD" -C -b -i "$path" || echo "AVISO: falha em $f — continuando"
  fi
done

echo "==> db-init concluído."