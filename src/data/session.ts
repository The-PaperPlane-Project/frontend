import { storageKeys } from './database';

const USER_ID_STORAGE_KEY = 'paper-plane-user-id';
const SESSION_EVENT_NAME = 'paper-plane-session-change';

const canUseBrowserStorage = () => {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
};

const emitSessionChange = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SESSION_EVENT_NAME));
  }
};

export const saveUserSession = (email: string, token: string, userId: number) => {
  if (!canUseBrowserStorage()) return;

  window.localStorage.setItem(storageKeys.userAuthToken, token);
  window.localStorage.setItem(storageKeys.userEmail, email);
  window.localStorage.setItem(USER_ID_STORAGE_KEY, String(userId));
  emitSessionChange();
};

export const clearUserSession = () => {
  if (!canUseBrowserStorage()) return;

  window.localStorage.removeItem(storageKeys.userAuthToken);
  window.localStorage.removeItem(storageKeys.userEmail);
  window.localStorage.removeItem(USER_ID_STORAGE_KEY);
  emitSessionChange();
};

export const getUserToken = (): string => {
  if (!canUseBrowserStorage()) return '';
  return window.localStorage.getItem(storageKeys.userAuthToken) ?? '';
};

export const getCurrentUserEmail = (): string => {
  if (!canUseBrowserStorage()) return '';
  return window.localStorage.getItem(storageKeys.userEmail) ?? '';
};

export const getCurrentUserId = (): number | null => {
  if (!canUseBrowserStorage()) return null;

  const value = window.localStorage.getItem(USER_ID_STORAGE_KEY);
  const id = Number(value);

  return Number.isInteger(id) && id > 0 ? id : null;
};

export const isUserLoggedIn = (): boolean => {
  return Boolean(getUserToken() && getCurrentUserId());
};

export const subscribeSessionChange = (listener: () => void): (() => void) => {
  if (typeof window === 'undefined') return () => undefined;

  window.addEventListener(SESSION_EVENT_NAME, listener);
  window.addEventListener('storage', listener);

  return () => {
    window.removeEventListener(SESSION_EVENT_NAME, listener);
    window.removeEventListener('storage', listener);
  };
};
