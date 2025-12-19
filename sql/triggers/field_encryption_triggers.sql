CREATE OR REPLACE FUNCTION encrypt_user_data() RETURNS TRIGGER AS $$
BEGIN
    NEW.encrypted_field1 := encrypt(NEW.field1, 'encryption_key');
    NEW.encrypted_field2 := encrypt(NEW.field2, 'encryption_key');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION decrypt_user_data() RETURNS TRIGGER AS $$
BEGIN
    NEW.field1 := decrypt(OLD.encrypted_field1, 'encryption_key');
    NEW.field2 := decrypt(OLD.encrypted_field2, 'encryption_key');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER before_insert_users
BEFORE INSERT ON users
FOR EACH ROW
EXECUTE FUNCTION encrypt_user_data();

CREATE TRIGGER before_update_users
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION encrypt_user_data();

CREATE TRIGGER after_select_users
AFTER SELECT ON users
FOR EACH ROW
EXECUTE FUNCTION decrypt_user_data();