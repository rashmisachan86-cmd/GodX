import { VaultService } from '../../services/vault-service';

let vaultServiceInstance: VaultService | null = null;

export function initAdminVault(vs: VaultService) {
  vaultServiceInstance = vs;
}

export default {
  async storeSecret(key: string, value: string): Promise<void> {
    if (!vaultServiceInstance) throw new Error('AdminVault not initialized. Call initAdminVault with a VaultService instance.');
    if (typeof (vaultServiceInstance as any).storeSecret !== 'function') {
      throw new Error('VaultService does not implement storeSecret');
    }
    return (vaultServiceInstance as any).storeSecret(key, value);
  },

  async retrieveSecret(key: string): Promise<string | null> {
    if (!vaultServiceInstance) throw new Error('AdminVault not initialized. Call initAdminVault with a VaultService instance.');
    if (typeof (vaultServiceInstance as any).retrieveSecret !== 'function') {
      throw new Error('VaultService does not implement retrieveSecret');
    }
    return (vaultServiceInstance as any).retrieveSecret(key);
  },

  async deleteSecret(key: string): Promise<void> {
    if (!vaultServiceInstance) throw new Error('AdminVault not initialized. Call initAdminVault with a VaultService instance.');
    if (typeof (vaultServiceInstance as any).deleteSecret !== 'function') {
      throw new Error('VaultService does not implement deleteSecret');
    }
    return (vaultServiceInstance as any).deleteSecret(key);
  },

  async listSecrets(): Promise<string[]> {
    if (!vaultServiceInstance) throw new Error('AdminVault not initialized. Call initAdminVault with a VaultService instance.');
    if (typeof (vaultServiceInstance as any).listSecrets !== 'function') {
      throw new Error('VaultService does not implement listSecrets');
    }
    return (vaultServiceInstance as any).listSecrets();
  },
};