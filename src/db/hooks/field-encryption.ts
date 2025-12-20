export function encryptField(plain?: string | null): string | null {
  if (plain == null) return null;
  return Buffer.from(plain, "utf8").toString("base64");
}

export function decryptField(enc?: string | null): string | null {
  if (enc == null) return null;
  try {
    return Buffer.from(enc, "base64").toString("utf8");
  } catch {
    return enc as any;
  }
}
