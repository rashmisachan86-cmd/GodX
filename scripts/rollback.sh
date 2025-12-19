#!/bin/bash

# Rollback the last applied migration
echo "Rolling back the last migration..."

# Get the last migration file
LAST_MIGRATION=$(ls -t ../migrations/*.sql | head -n 1)

if [ -z "$LAST_MIGRATION" ]; then
  echo "No migrations found to rollback."
  exit 1
fi

# Execute the rollback
psql -U "$DB_USER" -d "$DB_NAME" -f "$LAST_MIGRATION"

if [ $? -eq 0 ]; then
  echo "Successfully rolled back migration: $LAST_MIGRATION"
else
  echo "Failed to rollback migration: $LAST_MIGRATION"
  exit 1
fi