"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initAdminVault = void 0;
let vaultServiceInstance = null;
function initAdminVault(vs) {
    vaultServiceInstance = vs;
}
exports.initAdminVault = initAdminVault;
exports.default = {
    async storeSecret(key, value) {
        if (!vaultServiceInstance)
            throw new Error('AdminVault not initialized. Call initAdminVault with a VaultService instance.');
        if (typeof vaultServiceInstance.storeSecret !== 'function') {
            throw new Error('VaultService does not implement storeSecret');
        }
        return vaultServiceInstance.storeSecret(key, value);
    },
    async retrieveSecret(key) {
        if (!vaultServiceInstance)
            throw new Error('AdminVault not initialized. Call initAdminVault with a VaultService instance.');
        if (typeof vaultServiceInstance.retrieveSecret !== 'function') {
            throw new Error('VaultService does not implement retrieveSecret');
        }
        return vaultServiceInstance.retrieveSecret(key);
    },
    async deleteSecret(key) {
        if (!vaultServiceInstance)
            throw new Error('AdminVault not initialized. Call initAdminVault with a VaultService instance.');
        if (typeof vaultServiceInstance.deleteSecret !== 'function') {
            throw new Error('VaultService does not implement deleteSecret');
        }
        return vaultServiceInstance.deleteSecret(key);
    },
    async listSecrets() {
        if (!vaultServiceInstance)
            throw new Error('AdminVault not initialized. Call initAdminVault with a VaultService instance.');
        if (typeof vaultServiceInstance.listSecrets !== 'function') {
            throw new Error('VaultService does not implement listSecrets');
        }
        return vaultServiceInstance.listSecrets();
    },
};
