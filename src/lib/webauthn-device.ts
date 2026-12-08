import { generateKeyPair, signBytes } from './p256-ecdsa';
import type { DeviceAuthType, DeviceRegistrationPayload, WebAuthnRegistrationOptions } from '../types';

const DB_NAME = 'CorpAuthSecureDeviceDB';
const DB_VERSION = 1;
const STORE_NAME = 'deviceCredentials';

interface StoredDeviceRecord {
  credentialId: string;
  employeeId: string;
  kind: 'WEBCRYPTO_NON_EXTRACTABLE' | 'LAN_ECDSA_P256';
  privateKey?: CryptoKey;
  privateScalarHex?: string;
  createdAt?: string;
}

export interface SignedDeviceProof {
  authType: DeviceAuthType;
  credentialId: string;
  signature: string;
  authenticatorData?: string;
  clientDataJSON?: string;
  userHandle?: string | null;
}

export function isSecureCryptoAvailable(): boolean {
  return Boolean(window.isSecureContext && window.crypto && window.crypto.subtle);
}

export function isWebAuthnAvailable(): boolean {
  return Boolean(window.isSecureContext && window.PublicKeyCredential && navigator.credentials);
}

export function isLanP256Available(): boolean {
  return Boolean(window.indexedDB && window.crypto && window.crypto.getRandomValues);
}

export function detectDeviceMeta(): { deviceType: string; defaultDeviceName: string } {
  const ua = navigator.userAgent || '';
  let deviceType = 'DESKTOP_BROWSER';
  if (/Android/i.test(ua)) deviceType = 'ANDROID_MOBILE';
  else if (/iPhone/i.test(ua)) deviceType = 'IOS_IPHONE';
  else if (/iPad/i.test(ua)) deviceType = 'IOS_IPAD';
  else if (/Mobile/i.test(ua)) deviceType = 'MOBILE_BROWSER';

  let osLabel = 'Browser Device';
  if (/Android/i.test(ua)) osLabel = 'Android Mobile';
  else if (/iPhone/i.test(ua)) osLabel = 'Apple iPhone';
  else if (/iPad/i.test(ua)) osLabel = 'Apple iPad';
  else if (/Windows/i.test(ua)) osLabel = 'Windows Device';
  else if (/Mac OS/i.test(ua)) osLabel = 'macOS Device';
  else if (/Linux/i.test(ua)) osLabel = 'Linux Device';

  let browserLabel = 'Web Browser';
  if (/Edg\//i.test(ua)) browserLabel = 'Edge';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browserLabel = 'Chrome';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browserLabel = 'Safari';
  else if (/Firefox\//i.test(ua)) browserLabel = 'Firefox';

  return {
    deviceType,
    defaultDeviceName: `${osLabel} (${browserLabel})`,
  };
}

function base64UrlToUint8Array(base64Url: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i++) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes;
}

function arrayBufferToBase64Url(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function arrayBufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function openDeviceDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'credentialId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open secure device keystore.'));
  });
}

async function saveDeviceCredential(record: StoredDeviceRecord): Promise<void> {
  const db = await openDeviceDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put({
      ...record,
      createdAt: new Date().toISOString(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to store device credential in IndexedDB.'));
  });
}

async function getDeviceCredential(credentialId: string): Promise<StoredDeviceRecord | null> {
  const db = await openDeviceDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(credentialId);
    req.onsuccess = () => resolve((req.result as StoredDeviceRecord | undefined) || null);
    req.onerror = () => reject(req.error || new Error('Failed to read device credential from IndexedDB.'));
  });
}

async function registerWebCryptoEcdsaKey(
  options: WebAuthnRegistrationOptions,
  deviceName: string,
  deviceType: string
): Promise<DeviceRegistrationPayload> {
  const keyPair = await window.crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign', 'verify']
  );

  const spkiBuffer = await window.crypto.subtle.exportKey('spki', keyPair.publicKey);
  const pubDigest = await window.crypto.subtle.digest('SHA-256', spkiBuffer);
  const credentialId = arrayBufferToBase64Url(pubDigest);

  const challengeBytes = new TextEncoder().encode(options.challenge);
  const signatureBuffer = await window.crypto.subtle.sign(
    { name: 'ECDSA', hash: { name: 'SHA-256' } },
    keyPair.privateKey,
    challengeBytes
  );

  await saveDeviceCredential({
    credentialId,
    employeeId: options.userName,
    kind: 'WEBCRYPTO_NON_EXTRACTABLE',
    privateKey: keyPair.privateKey,
  });

  return {
    authType: 'ECDSA_P256',
    credentialId,
    deviceName,
    deviceType,
    publicKeySpki: arrayBufferToBase64(spkiBuffer),
    registrationSignature: arrayBufferToBase64(signatureBuffer),
    challenge: options.challenge,
  };
}

async function registerLanEcdsaKey(
  options: WebAuthnRegistrationOptions,
  deviceName: string,
  deviceType: string
): Promise<DeviceRegistrationPayload> {
  const kp = generateKeyPair();
  const credentialId = arrayBufferToBase64Url(kp.credentialDigestBytes);
  const challengeBytes = new TextEncoder().encode(options.challenge);
  const sigBytes = signBytes(kp.privateScalarHex, challengeBytes);

  await saveDeviceCredential({
    credentialId,
    employeeId: options.userName,
    kind: 'LAN_ECDSA_P256',
    privateScalarHex: kp.privateScalarHex,
  });

  return {
    authType: 'ECDSA_P256',
    credentialId,
    deviceName,
    deviceType,
    publicKeySpki: arrayBufferToBase64(kp.spkiBytes),
    registrationSignature: arrayBufferToBase64(sigBytes),
    challenge: options.challenge,
  };
}

export async function registerDevice(
  options: WebAuthnRegistrationOptions,
  customDeviceName?: string,
  mode: 'AUTO' | 'WEBAUTHN' = 'AUTO'
): Promise<DeviceRegistrationPayload> {
  const meta = detectDeviceMeta();
  const deviceName = (customDeviceName && customDeviceName.trim()) || meta.defaultDeviceName;

  if ((mode === 'WEBAUTHN' || mode === 'AUTO') && isWebAuthnAvailable()) {
    try {
      const publicKeyOptions: PublicKeyCredentialCreationOptions = {
        challenge: base64UrlToUint8Array(options.challenge),
        rp: {
          id: options.rpId || window.location.hostname,
          name: options.rpName || 'NovaHomo Enterprise Chat',
        },
        user: {
          id: base64UrlToUint8Array(options.userId),
          name: options.userName,
          displayName: options.userDisplayName,
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          residentKey: 'preferred',
          userVerification: 'preferred',
        },
        timeout: 60000,
        attestation: 'none',
      };

      const credential = (await navigator.credentials.create({
        publicKey: publicKeyOptions,
      })) as PublicKeyCredential | null;

      if (credential) {
        const response = credential.response as AuthenticatorAttestationResponse;
        const transports =
          typeof response.getTransports === 'function' ? response.getTransports() : [];
        return {
          authType: 'WEBAUTHN',
          credentialId: arrayBufferToBase64Url(credential.rawId),
          deviceName,
          deviceType: meta.deviceType,
          attestationObject: arrayBufferToBase64Url(response.attestationObject),
          clientDataJSON: arrayBufferToBase64Url(response.clientDataJSON),
          transports,
        };
      }
    } catch (err) {
      if (mode === 'WEBAUTHN') {
        const message = err instanceof Error ? err.message : String(err);
        throw new Error(`WebAuthn Passkey registration failed: ${message}`);
      }
    }
  }

  if (isSecureCryptoAvailable()) {
    return registerWebCryptoEcdsaKey(options, deviceName, meta.deviceType);
  }

  if (isLanP256Available()) {
    return registerLanEcdsaKey(options, deviceName, meta.deviceType);
  }

  throw new Error('Browser does not support IndexedDB or cryptographic random generation required for device binding.');
}

export async function signChallengeWithRegisteredDevice(challengeInfo: {
  authType: DeviceAuthType;
  credentialId: string;
  rpId?: string;
  webauthnChallenge?: string;
  challenge?: string;
}): Promise<SignedDeviceProof> {
  const { authType, credentialId, rpId, webauthnChallenge, challenge } = challengeInfo;
  const challengeStr = webauthnChallenge || challenge || '';

  if (authType === 'WEBAUTHN') {
    if (!isWebAuthnAvailable()) {
      throw new Error('Unauthorized Device! WebAuthn requires HTTPS/localhost on this browser.');
    }
    let assertion: PublicKeyCredential | null = null;
    try {
      assertion = (await navigator.credentials.get({
        publicKey: {
          challenge: base64UrlToUint8Array(challengeStr),
          rpId: rpId || window.location.hostname,
          allowCredentials: [
            {
              type: 'public-key',
              id: base64UrlToUint8Array(credentialId),
            },
          ],
          userVerification: 'preferred',
          timeout: 55000,
        },
      })) as PublicKeyCredential | null;
    } catch {
      throw new Error('Unauthorized Device! Please use your registered mobile phone.');
    }

    if (!assertion) {
      throw new Error('Unauthorized Device! Please use your registered mobile phone.');
    }

    const response = assertion.response as AuthenticatorAssertionResponse;
    return {
      authType: 'WEBAUTHN',
      credentialId: arrayBufferToBase64Url(assertion.rawId),
      authenticatorData: arrayBufferToBase64Url(response.authenticatorData),
      clientDataJSON: arrayBufferToBase64Url(response.clientDataJSON),
      signature: arrayBufferToBase64Url(response.signature),
      userHandle: response.userHandle ? arrayBufferToBase64Url(response.userHandle) : null,
    };
  }

  const storedRecord = await getDeviceCredential(credentialId);
  if (!storedRecord) {
    throw new Error('Unauthorized Device! Please use your registered mobile phone.');
  }

  const challengeBytes = new TextEncoder().encode(challengeStr);

  if (storedRecord.privateKey && isSecureCryptoAvailable()) {
    const signatureBuffer = await window.crypto.subtle.sign(
      { name: 'ECDSA', hash: { name: 'SHA-256' } },
      storedRecord.privateKey,
      challengeBytes
    );
    return {
      authType: 'ECDSA_P256',
      credentialId,
      signature: arrayBufferToBase64(signatureBuffer),
    };
  }

  if (storedRecord.privateScalarHex && isLanP256Available()) {
    const sigBytes = signBytes(storedRecord.privateScalarHex, challengeBytes);
    return {
      authType: 'ECDSA_P256',
      credentialId,
      signature: arrayBufferToBase64(sigBytes),
    };
  }

  throw new Error('Unauthorized Device! Please use your registered mobile phone.');
}
