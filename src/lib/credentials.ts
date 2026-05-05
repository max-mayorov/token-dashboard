import { useSyncExternalStore } from 'react';
import type { Credential, ProviderId } from '~/providers/types';

const STORAGE_KEY = 'tokenDashboard.credentials.v1';

type Store = Record<ProviderId, Credential | undefined>;

const listeners = new Set<() => void>();

function readStore(): Store {
  if (typeof window === 'undefined') return {} as Store;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {} as Store;
    return JSON.parse(raw) as Store;
  } catch {
    return {} as Store;
  }
}

function writeStore(next: Store) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

let cache: Store | null = null;
function getSnapshot(): Store {
  if (cache === null) cache = readStore();
  return cache;
}

function subscribe(cb: () => void): () => void {
  const wrapped = () => {
    cache = readStore();
    cb();
  };
  listeners.add(wrapped);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) wrapped();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(wrapped);
    window.removeEventListener('storage', onStorage);
  };
}

export function useCredentials(): {
  credentials: Credential[];
  byId: Store;
  upsert: (cred: Credential) => void;
  remove: (id: ProviderId) => void;
} {
  const store = useSyncExternalStore(subscribe, getSnapshot, () => ({} as Store));
  const credentials = Object.values(store).filter(Boolean) as Credential[];
  return {
    credentials,
    byId: store,
    upsert: (cred) => {
      const next = { ...readStore(), [cred.providerId]: cred };
      cache = next;
      writeStore(next);
    },
    remove: (id) => {
      const next = { ...readStore() };
      delete next[id];
      cache = next;
      writeStore(next);
    },
  };
}
