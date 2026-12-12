import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { splitDeviceData, attachDeviceData } from './deviceData';

export const mobile = true;
const endpoint = 'https://alltrack-hazel.vercel.app/api/account';
const sessionKey = 'alltrack.session.v1';
const client = { 'X-AllTrack-Client': 'mobile' };

export async function signIn(name: string, password: string, expected = '') {
  const response = await fetch(endpoint, {
    method: 'POST', credentials: 'omit',
    headers: { ...client, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'name=' + encodeURIComponent(name) + '&password=' + encodeURIComponent(password),
  });
  if (response.status === 401) return false;
  if (!response.ok) throw new Error();
  const result = await response.json();
  if (!result.token || !result.name || (expected && expected !== result.name)) return false;
  await SecureStore.setItemAsync(sessionKey, result.token, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
  return true;
}

export const signOut = () => SecureStore.deleteItemAsync(sessionKey);

export async function requestDiary(options?: RequestInit) {
  const token = await SecureStore.getItemAsync(sessionKey);
  if (!token) return { status: 401, ok: false } as Response;
  return fetch(endpoint, {
    ...options, credentials: 'omit',
    headers: { ...options?.headers, ...client, Authorization: 'Bearer ' + token },
  });
}

const localKey = (name: string) => 'alltrack.device.' + name;

export async function prepareSave(name: string, value: string) {
  const { diary, device } = splitDeviceData(value);
  await AsyncStorage.setItem(localKey(name), device);
  return diary;
}

export async function prepareLoad(name: string, value: string) {
  return attachDeviceData(value, await AsyncStorage.getItem(localKey(name)));
}
