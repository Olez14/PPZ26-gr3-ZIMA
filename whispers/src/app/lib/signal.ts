import {
  KeyHelper,
  SignalProtocolAddress,
  SessionBuilder,
  SessionCipher,
  StorageType,
  KeyPairType,
  Direction,
  SessionRecordType,
} from '@privacyresearch/libsignal-protocol-typescript';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://ppz26-gr3-zima-production.up.railway.app';

// --- Konwersje ArrayBuffer <-> Base64 ---
export function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// --- Magazyn kluczy i sesji w pamięci dla bieżącej sesji ---
class InMemorySignalStore implements StorageType {
  private identityKeyPair?: KeyPairType;
  private registrationId?: number;
  private preKeys = new Map<string, KeyPairType>();
  private signedPreKeys = new Map<string, KeyPairType>();
  private sessions = new Map<string, SessionRecordType>();
  private identities = new Map<string, ArrayBuffer>();

  setIdentity(identityKeyPair: KeyPairType, registrationId: number) {
    this.identityKeyPair = identityKeyPair;
    this.registrationId = registrationId;
  }

  async getIdentityKeyPair(): Promise<KeyPairType | undefined> {
    return this.identityKeyPair;
  }

  async getLocalRegistrationId(): Promise<number | undefined> {
    return this.registrationId;
  }

  async isTrustedIdentity(
    _identifier: string,
    _identityKey: ArrayBuffer,
    _direction: Direction
  ): Promise<boolean> {
    return true;
  }

  async saveIdentity(encodedAddress: string, publicKey: ArrayBuffer): Promise<boolean> {
    const existing = this.identities.get(encodedAddress);
    this.identities.set(encodedAddress, publicKey);
    return !!existing;
  }

  async loadPreKey(keyId: string | number): Promise<KeyPairType | undefined> {
    return this.preKeys.get(String(keyId));
  }

  async storePreKey(keyId: string | number, keyPair: KeyPairType): Promise<void> {
    this.preKeys.set(String(keyId), keyPair);
  }

  async removePreKey(keyId: string | number): Promise<void> {
    this.preKeys.delete(String(keyId));
  }

  async loadSignedPreKey(keyId: string | number): Promise<KeyPairType | undefined> {
    return this.signedPreKeys.get(String(keyId));
  }

  async storeSignedPreKey(keyId: string | number, keyPair: KeyPairType): Promise<void> {
    this.signedPreKeys.set(String(keyId), keyPair);
  }

  async removeSignedPreKey(keyId: string | number): Promise<void> {
    this.signedPreKeys.delete(String(keyId));
  }

  async loadSession(encodedAddress: string): Promise<SessionRecordType | undefined> {
    return this.sessions.get(encodedAddress);
  }

  async storeSession(encodedAddress: string, record: SessionRecordType): Promise<void> {
    this.sessions.set(encodedAddress, record);
  }

  async removeSession(encodedAddress: string): Promise<void> {
    this.sessions.delete(encodedAddress);
  }

  clearSessionsForUser(username: string) {
    for (const key of Array.from(this.sessions.keys())) {
      if (key.startsWith(`${username}.`)) {
        this.sessions.delete(key);
      }
    }
  }
}

interface RemoteDeviceInfo {
  deviceId: number;
  registrationId: number;
}

interface BundleDevice {
  deviceId: number;
  registrationId: number;
  identityKey: string;
  signedPreKey: {
    keyId: number;
    publicKey: string;
    signature: string;
  };
  oneTimePreKey: {
    keyId: number;
    publicKey: string;
  } | null;
}

export interface IncomingServerMessage {
  id: string;
  guid: string;
  type: number; // 1 = PreKey, 2 = zwykła
  content: string; // base64
  createdAt: string;
  senderUsername: string | null;
  senderDeviceId: number | null;
}

let store = new InMemorySignalStore();
const remoteDevicesCache = new Map<string, RemoteDeviceInfo[]>();

export function resetSignalState() {
  store = new InMemorySignalStore();
  remoteDevicesCache.clear();
}

// 1. Generuje prawdziwą parę kluczy Signala + registrationId przed /auth/register lub /auth/login
export async function prepareSignalRegistration(): Promise<{
  registrationId: number;
  identityKey: string;
}> {
  resetSignalState();
  const registrationId = KeyHelper.generateRegistrationId();
  const identityKeyPair = await KeyHelper.generateIdentityKeyPair();
  store.setIdentity(identityKeyPair, registrationId);

  const identityKey = arrayBufferToBase64(identityKeyPair.pubKey);
  localStorage.setItem('whispers_public_key', identityKey);
  return { registrationId, identityKey };
}

// 2. Wgrywa SignedPreKey + 20 OneTimePreKeys przez PUT /keys zaraz po zalogowaniu
export async function uploadPreKeys(token: string): Promise<void> {
  const identityKeyPair = await store.getIdentityKeyPair();
  if (!identityKeyPair) throw new Error('Brak klucza tożsamości');

  const signedPreKeyId = 1;
  const signedPreKey = await KeyHelper.generateSignedPreKey(identityKeyPair, signedPreKeyId);
  await store.storeSignedPreKey(signedPreKeyId, signedPreKey.keyPair);

  const oneTimePreKeys: Array<{ keyId: number; publicKey: string }> = [];
  for (let id = 1; id <= 20; id++) {
    const preKey = await KeyHelper.generatePreKey(id);
    await store.storePreKey(id, preKey.keyPair);
    oneTimePreKeys.push({
      keyId: id,
      publicKey: arrayBufferToBase64(preKey.keyPair.pubKey),
    });
  }

  const res = await fetch(`${API_URL}/keys`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      signedPreKey: {
        keyId: signedPreKey.keyId,
        publicKey: arrayBufferToBase64(signedPreKey.keyPair.pubKey),
        signature: arrayBufferToBase64(signedPreKey.signature),
      },
      oneTimePreKeys,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Błąd wgrywania kluczy (${res.status})`);
  }
}

// 3. Pobiera klucze wszystkich urządzeń odbiorcy i buduje sesje X3DH
async function ensureSessionsForUser(
  recipientUsername: string,
  token: string,
  forceRefresh = false
): Promise<RemoteDeviceInfo[]> {
  const uname = recipientUsername.toLowerCase();
  if (!forceRefresh && remoteDevicesCache.has(uname)) {
    return remoteDevicesCache.get(uname)!;
  }

  if (forceRefresh) {
    store.clearSessionsForUser(uname);
    remoteDevicesCache.delete(uname);
  }

  const res = await fetch(`${API_URL}/keys/username`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ username: uname }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Nie udało się pobrać kluczy dla ${uname}`);
  }

  const data: { username: string; devices: BundleDevice[] } = await res.json();
  const deviceInfos: RemoteDeviceInfo[] = [];

  for (const dev of data.devices) {
    const address = new SignalProtocolAddress(uname, dev.deviceId);
    const existingSession = await store.loadSession(address.toString());

    if (!existingSession || forceRefresh) {
      const builder = new SessionBuilder(store, address);
      await builder.processPreKey({
        registrationId: dev.registrationId,
        identityKey: base64ToArrayBuffer(dev.identityKey),
        signedPreKey: {
          keyId: dev.signedPreKey.keyId,
          publicKey: base64ToArrayBuffer(dev.signedPreKey.publicKey),
          signature: base64ToArrayBuffer(dev.signedPreKey.signature),
        },
        preKey: dev.oneTimePreKey
          ? {
              keyId: dev.oneTimePreKey.keyId,
              publicKey: base64ToArrayBuffer(dev.oneTimePreKey.publicKey),
            }
          : undefined,
      });
    }

    deviceInfos.push({
      deviceId: dev.deviceId,
      registrationId: dev.registrationId,
    });
  }

  remoteDevicesCache.set(uname, deviceInfos);
  return deviceInfos;
}

// 4. Szyfruje tekst dla wszystkich urządzeń odbiorcy i wysyła POST /messages/send
export async function encryptAndSendMessage(
  recipientUsername: string,
  plaintext: string,
  token: string,
  isRetry = false
): Promise<void> {
  const uname = recipientUsername.toLowerCase();
  const devices = await ensureSessionsForUser(uname, token, isRetry);

  const plaintextBuf = new TextEncoder().encode(plaintext).buffer;
  const encryptedPayloads: Array<{
    deviceId: number;
    registrationId: number;
    type: number;
    content: string;
  }> = [];

  for (const dev of devices) {
    const address = new SignalProtocolAddress(uname, dev.deviceId);
    const cipher = new SessionCipher(store, address);
    const ciphertext = await cipher.encrypt(plaintextBuf);

    // libsignal: 3 = PreKey, 1 = Whisper  -->  backend: 1 = PreKey, 2 = zwykła
    const backendType = ciphertext.type === 3 ? 1 : 2;
    const contentBase64 = btoa(ciphertext.body || '');

    encryptedPayloads.push({
      deviceId: dev.deviceId,
      registrationId: dev.registrationId,
      type: backendType,
      content: contentBase64,
    });
  }

  const res = await fetch(`${API_URL}/messages/send`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      username: uname,
      messages: encryptedPayloads,
    }),
  });

  // Jeśli odbiorca zalogował się na nowym urządzeniu / wylogował (409 lub 410), odśwież klucze i ponów raz
  if ((res.status === 409 || res.status === 410) && !isRetry) {
    return encryptAndSendMessage(recipientUsername, plaintext, token, true);
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Błąd wysyłania (${res.status})`);
  }
}

// 5. Odszyfrowuje pojedynczą wiadomość pobraną z GET /messages
export async function decryptIncomingMessage(msg: IncomingServerMessage): Promise<string> {
  if (!msg.senderUsername || !msg.senderDeviceId) {
    return '[Nieznany nadawca]';
  }

  const address = new SignalProtocolAddress(
    msg.senderUsername.toLowerCase(),
    msg.senderDeviceId
  );
  const cipher = new SessionCipher(store, address);
  const cipherBuf = base64ToArrayBuffer(msg.content);

  let plaintextBuf: ArrayBuffer;
  if (msg.type === 1) {
    plaintextBuf = await cipher.decryptPreKeyWhisperMessage(cipherBuf);
  } else {
    plaintextBuf = await cipher.decryptWhisperMessage(cipherBuf);
  }

  return new TextDecoder().decode(plaintextBuf);
}