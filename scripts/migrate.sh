#!/bin/bash

# Navigate to the migrations directory
cd ../migrations

# Apply all pending migrations
for migration in $(ls *.sql | sort); do
    echo "Applying migration: $migration"
    psql -U "$DB_USER" -d "$DB_NAME" -f "$migration"
done

echo "All migrations applied successfully."