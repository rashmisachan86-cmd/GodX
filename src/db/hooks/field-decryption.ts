import { QueryRunner } from 'typeorm';
import { decrypt } from '../../services/vault-service';

export async function fieldDecryptionHook(queryRunner: QueryRunner, entity: any) {
    // Assuming the entity has an 'encryptedField' that needs to be decrypted
    if (entity.encryptedField) {
        entity.decryptedField = await decrypt(entity.encryptedField);
    }
    return entity;
}