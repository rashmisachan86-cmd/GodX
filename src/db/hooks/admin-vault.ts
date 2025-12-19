import { VaultService } from '../../services/vault-service';

class AdminVault {
    private vaultService: VaultService;

    constructor() {
        this.vaultService = new VaultService();
    }

    async storeSecret(key: string, value: string): Promise<void> {
        await this.vaultService.storeSecret(key, value);
    }

    async retrieveSecret(key: string): Promise<string | null> {
        return await this.vaultService.retrieveSecret(key);
    }

    async deleteSecret(key: string): Promise<void> {
        await this.vaultService.deleteSecret(key);
    }

    async listSecrets(): Promise<string[]> {
        return await this.vaultService.listSecrets();
    }
}

export default new AdminVault();