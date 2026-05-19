import { airplaneApi, cityApi, databaseApi, flightApi } from './api';
import { storageKeys } from './database';

export type DataKey = string;

export interface DataSource {
  read<T>(key: DataKey, fallback: T): T;
  write<T>(key: DataKey, value: T): void;
  subscribe(key: DataKey, listener: () => void): () => void;
}

const getStorageEventName = (key: DataKey) => `paper-plane-storage:${key}`;

const canUseBrowserStorage = () => {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
};

const syncedStorageKeys = {
  [storageKeys.planes]: 'planes',
  [storageKeys.cities]: 'cities',
  [storageKeys.flights]: 'flights',
  [storageKeys.passengers]: 'passengers',
  [storageKeys.tickets]: 'tickets',
  [storageKeys.users]: 'users',
} as const;

type AirportDatabasePayload = Record<string, unknown>;

const dispatchStorageEvent = (key: DataKey) => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(getStorageEventName(key)));
};

const readFromLocalStorage = <T,>(key: DataKey, fallback: T): T => {
  if (!canUseBrowserStorage()) return fallback;

  try {
    const savedValue = window.localStorage.getItem(key);
    return savedValue ? (JSON.parse(savedValue) as T) : fallback;
  } catch {
    return fallback;
  }
};

const writeToLocalStorage = <T,>(key: DataKey, value: T) => {
  if (!canUseBrowserStorage()) return;

  window.localStorage.setItem(key, JSON.stringify(value));
  dispatchStorageEvent(key);
};

const applyRemotePayloadToCache = (payload: AirportDatabasePayload) => {
  Object.entries(syncedStorageKeys).forEach(([storageKey, payloadKey]) => {
    if (payload[payloadKey] !== undefined) {
      writeToLocalStorage(storageKey, payload[payloadKey]);
    }
  });
};

export const localStorageDataSource: DataSource = {
  read: readFromLocalStorage,
  write: writeToLocalStorage,

  subscribe(key: DataKey, listener: () => void) {
    if (!canUseBrowserStorage()) return () => undefined;

    const handleStorageChange = () => listener();
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener(getStorageEventName(key), handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener(getStorageEventName(key), handleStorageChange);
    };
  },
};

/**
 * Refreshes frontend cache from backend.
 *
 * SQL DB is the source of truth. localStorage is used only as UI cache, so
 * writes must be done through endpoint-specific API calls before this refresh.
 */
export const refreshAirportDatabase = async (): Promise<void> => {
  if (!canUseBrowserStorage()) return;

  const [databasePayload, planes, cities, flights] = await Promise.all([
    databaseApi.get(),
    airplaneApi.list(),
    cityApi.list(),
    flightApi.list(),
  ]);

  applyRemotePayloadToCache({
    ...databasePayload,
    planes,
    cities,
    flights,
  });
};

const createApiDatabaseDataSource = (): DataSource => {
  let isBootstrapped = false;

  const bootstrap = async () => {
    if (!canUseBrowserStorage() || isBootstrapped) return;
    isBootstrapped = true;

    try {
      await refreshAirportDatabase();
    } catch (error) {
      console.warn(
        '[PaperPlane] Backend недоступен, данные с сервера не обновлены:',
        error,
      );
    }
  };

  void bootstrap();

  return {
    read: readFromLocalStorage,

    write<T>(key: DataKey, value: T) {
      // Cache-only write. Server mutations are performed via typed API methods
      // such as passengerApi.create, ticketApi.book, adminApi.createFlight, etc.
      writeToLocalStorage(key, value);
    },

    subscribe: localStorageDataSource.subscribe,
  };
};

export const airportDataSource = createApiDatabaseDataSource();
