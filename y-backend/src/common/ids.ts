import { randomBytes } from 'node:crypto';

export function newUuid(): Buffer {
  const bytes = randomBytes(16);
  bytes.writeUIntBE(Date.now(), 0, 6);
  bytes[6] = (bytes[6] & 0x0f) | 0x70; // wersja 7
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // wariant
  return bytes;
}

export function uuidToString(buf: Buffer): string {
  const h = buf.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function uuidFromString(str: string): Buffer {
  return Buffer.from(str.replace(/-/g, ''), 'hex');
}