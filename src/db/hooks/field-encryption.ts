import { QueryRunner } from 'typeorm';
import { encrypt, decrypt } from '../../services/vault-service';

export const fieldEncryptionHook = async (queryRunner: QueryRunner, entity: any) => {
    if (entity.password) {
        entity.password = await encrypt(entity.password);
    }
    // Add more fields as necessary
};

export const fieldDecryptionHook = async (queryRunner: QueryRunner, entity: any) => {
    if (entity.password) {
        entity.password = await decrypt(entity.password);
    }
    // Add more fields as necessary
};