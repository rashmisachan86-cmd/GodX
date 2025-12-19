# pg-encrypted-schema

This project implements a PostgreSQL database schema with field-level encryption and an admin vault separation. It provides a secure way to handle sensitive data by encrypting fields before they are stored in the database and decrypting them upon retrieval.

## Project Structure

- **src/**: Contains the source code for the application.
  - **db/**: Database-related files.
    - **index.ts**: Initializes the database connection and exports the client.
    - **connection.ts**: Logic for establishing a connection to the PostgreSQL database.
    - **migrations/**: Manages database migrations.
    - **hooks/**: Contains hooks for field encryption, decryption, and admin vault management.
  - **models/**: Defines the structure of the database tables and methods for data interaction.
  - **services/**: Provides services for interacting with the admin vault.

- **migrations/**: Contains SQL files for creating and modifying database schemas.
- **sql/**: Contains SQL functions and triggers for encryption and decryption.
- **tools/**: Contains scripts for initializing the admin vault.
- **scripts/**: Shell scripts for automating migration and rollback processes.
- **.env.example**: Example environment configuration.
- **package.json**: Project dependencies and scripts.
- **tsconfig.json**: TypeScript configuration.
- **knexfile.ts**: Knex.js configuration.

## Setup Instructions

1. Clone the repository.
2. Install dependencies using `npm install`.
3. Configure your database connection in the `.env` file based on the `.env.example`.
4. Run the migrations using the provided scripts:
   - To apply migrations: `./scripts/migrate.sh`
   - To rollback the last migration: `./scripts/rollback.sh`
5. Initialize the admin vault by running the SQL script located in `tools/vault/admin_vault_init.sql`.

## Usage

After setting up the project, you can interact with the database through the defined models and services. The field-level encryption ensures that sensitive data is securely stored, while the admin vault manages access to secrets.

For more detailed information on each component, refer to the respective README files in the `tools/vault` directory and the source code comments.