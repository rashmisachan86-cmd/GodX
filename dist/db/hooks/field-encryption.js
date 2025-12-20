"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.decryptField = exports.encryptField = void 0;
function encryptField(plain) {
    if (plain == null)
        return null;
    return Buffer.from(plain, "utf8").toString("base64");
}
exports.encryptField = encryptField;
function decryptField(enc) {
    if (enc == null)
        return null;
    try {
        return Buffer.from(enc, "base64").toString("utf8");
    }
    catch (_a) {
        return enc;
    }
}
exports.decryptField = decryptField;
