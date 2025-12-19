# Admin Vault Documentation

## Overview

The Admin Vault is a secure storage solution for sensitive information, such as encryption keys and access tokens, used within the pg-encrypted-schema project. This document outlines the setup and usage of the Admin Vault.

## Setup

1. **Initialize the Admin Vault**:
   Run the following SQL script to create the necessary schema and tables for the Admin Vault:
   ```sql
   \i tools/vault/admin_vault_init.sql
   ```

2. **Configure Access Controls**:
   Ensure that appropriate access controls are in place to restrict access to the Admin Vault. This includes defining roles and permissions for users who will interact with the vault.

3. **Store Secrets**:
   Use the `VaultService` class provided in `src/services/vault-service.ts` to store and retrieve secrets securely. This service abstracts the underlying database operations and provides a simple interface for managing secrets.

## Usage

- **Storing Secrets**:
  To store a secret, call the `storeSecret` method of the `VaultService` class, passing the necessary parameters such as the secret key and value.

- **Retrieving Secrets**:
  To retrieve a secret, use the `retrieveSecret` method of the `VaultService`, providing the secret key.

## Best Practices

- Regularly rotate secrets stored in the Admin Vault to minimize the risk of exposure.
- Implement logging and monitoring for access to the Admin Vault to detect any unauthorized access attempts.
- Ensure that sensitive information is encrypted before being stored in the vault.

## Conclusion

The Admin Vault is a critical component of the pg-encrypted-schema project, providing a secure way to manage sensitive information. Follow the setup and usage guidelines to ensure the security and integrity of your secrets.