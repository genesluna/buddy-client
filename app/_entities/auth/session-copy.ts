import { CurrentAccount } from './model';

const SESSION_COPY_KEY = 'buddy_session';
const LEGACY_USER_KEY = 'buddy_user';

export type SessionCopyRead =
  | { kind: 'copy'; account: CurrentAccount }
  | { kind: 'none' }
  | { kind: 'unknown' };

const NONE: SessionCopyRead = { kind: 'none' };
const UNKNOWN: SessionCopyRead = { kind: 'unknown' };

const listeners = new Set<() => void>();

let lastRaw: string | null = null;
let lastRead: SessionCopyRead = NONE;
let cleanedUp = false;

function parseCopy(raw: string): CurrentAccount | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }

  if (typeof data !== 'object' || data === null) return null;
  const obj = data as Record<string, unknown>;
  if (typeof obj.accountId !== 'string' || !Array.isArray(obj.profiles)) return null;

  const profiles = obj.profiles.filter(
    (profile): profile is CurrentAccount['profiles'][number] =>
      typeof profile === 'object' && profile !== null
  );

  return { ...(obj as unknown as CurrentAccount), profiles };
}

function readRaw(): string | null {
  try {
    return localStorage.getItem(SESSION_COPY_KEY);
  } catch {
    return null;
  }
}

function removeKey(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    return;
  }
}

function cleanUpOnce() {
  if (cleanedUp) return;
  cleanedUp = true;

  removeKey(LEGACY_USER_KEY);

  const raw = readRaw();
  if (raw !== null && parseCopy(raw) === null) {
    removeKey(SESSION_COPY_KEY);
  }
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function getSessionCopySnapshot(): SessionCopyRead {
  const raw = readRaw();
  if (raw === lastRaw) return lastRead;

  lastRaw = raw;
  const account = raw === null ? null : parseCopy(raw);
  lastRead = account ? { kind: 'copy', account } : NONE;
  return lastRead;
}

export function getSessionCopyServerSnapshot(): SessionCopyRead {
  return UNKNOWN;
}

export function subscribeSessionCopy(listener: () => void): () => void {
  cleanUpOnce();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function writeSessionCopy(account: CurrentAccount) {
  try {
    localStorage.setItem(SESSION_COPY_KEY, JSON.stringify(account));
  } catch {
    return;
  }
  notify();
}

export function clearSessionCopy() {
  removeKey(SESSION_COPY_KEY);
  notify();
}
