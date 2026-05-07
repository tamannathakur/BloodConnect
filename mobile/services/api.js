import axios from 'axios';
import { NativeModules, Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

function inferExpoDevHost() {
  const hostUriCandidates = [
    Constants.expoConfig?.hostUri,
    Constants.manifest2?.extra?.expoClient?.hostUri,
    Constants.manifest?.debuggerHost,
    Constants.expoGoConfig?.debuggerHost,
    Constants.expoGoConfig?.hostUri,
    Constants.expoGoConfig?.packagerOpts?.hostUri,
  ];

  const firstHostUriCandidate = hostUriCandidates.find((candidate) => typeof candidate === 'string' && candidate.length > 0);

  if (firstHostUriCandidate) {
    // hostUri/debuggerHost usually look like "192.168.1.12:8081" in Expo dev mode.
    return firstHostUriCandidate.split(':')[0];
  }

  // Fallback for environments where expoConfig hostUri is unavailable.
  const scriptURL = NativeModules?.SourceCode?.scriptURL;
  if (!scriptURL || typeof scriptURL !== 'string') {
    return null;
  }

  try {
    return new URL(scriptURL).hostname;
  } catch (error) {
    return null;
  }
}

function toApiBaseUrl(baseUrl) {
  const normalizedBaseUrl = String(baseUrl || '').trim().replace(/\/$/, '');
  if (!normalizedBaseUrl) {
    return null;
  }

  return normalizedBaseUrl.endsWith('/api') ? normalizedBaseUrl : `${normalizedBaseUrl}/api`;
}

function isLikelyLocalNetworkUrl(url) {
  if (!url) {
    return false;
  }

  try {
    const hostname = new URL(url).hostname;

    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '10.0.2.2') {
      return true;
    }

    return /^10\./.test(hostname) || /^192\.168\./.test(hostname) || /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(hostname);
  } catch (error) {
    return false;
  }
}

const emulatorBaseUrl = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';
const isLikelyPhysicalDevice = Platform.OS !== 'web' && Boolean(Constants.isDevice);
const inferredHost = inferExpoDevHost();
const inferredBaseUrl = inferredHost ? `http://${inferredHost}:5000` : emulatorBaseUrl;
const configuredBaseUrl = process.env.EXPO_PUBLIC_API_URL;

const normalizedConfiguredBaseUrl = toApiBaseUrl(configuredBaseUrl);
const normalizedInferredBaseUrl = toApiBaseUrl(inferredBaseUrl);
const normalizedEmulatorBaseUrl = isLikelyPhysicalDevice ? null : toApiBaseUrl(emulatorBaseUrl);

const preferInferredBeforeConfigured =
  Boolean(normalizedConfiguredBaseUrl) &&
  Boolean(normalizedInferredBaseUrl) &&
  normalizedConfiguredBaseUrl !== normalizedInferredBaseUrl &&
  isLikelyLocalNetworkUrl(normalizedConfiguredBaseUrl);

const baseUrlCandidates = [
  ...(preferInferredBeforeConfigured ? [normalizedInferredBaseUrl, normalizedConfiguredBaseUrl] : [normalizedConfiguredBaseUrl, normalizedInferredBaseUrl]),
  normalizedEmulatorBaseUrl,
]
  .map(toApiBaseUrl)
  .filter(Boolean)
  .filter((url, index, list) => list.indexOf(url) === index);

let activeBaseUrlIndex = 0;
let activeBaseUrl = baseUrlCandidates[activeBaseUrlIndex];

function setActiveBaseUrlIndex(nextIndex) {
  if (nextIndex < 0 || nextIndex >= baseUrlCandidates.length) {
    return;
  }

  activeBaseUrlIndex = nextIndex;
  activeBaseUrl = baseUrlCandidates[activeBaseUrlIndex];
  api.defaults.baseURL = activeBaseUrl;
}

function getAttemptIndex(config) {
  const attemptIndex = config?._apiBaseUrlAttemptIndex;
  return Number.isInteger(attemptIndex) ? attemptIndex : activeBaseUrlIndex;
}

function getRetryCount(config) {
  const retryCount = config?._apiBaseUrlRetryCount;
  return Number.isInteger(retryCount) ? retryCount : 0;
}

function getStartIndex(config) {
  const startIndex = config?._apiBaseUrlStartIndex;
  return Number.isInteger(startIndex) ? startIndex : 0;
}

export const RESOLVED_API_BASE_URL = activeBaseUrl;
export const API_BASE_URL_CANDIDATES = baseUrlCandidates;
export function getResolvedApiBaseUrl() {
  return activeBaseUrl;
}

const api = axios.create({
  baseURL: activeBaseUrl,
  timeout: 15000,
});

api.interceptors.request.use(async (config) => {
  if (!Number.isInteger(config?._apiBaseUrlStartIndex)) {
    // Start each top-level request from preferred candidate 0 so we can recover after Wi-Fi changes.
    config._apiBaseUrlStartIndex = 0;
    config._apiBaseUrlRetryCount = 0;
    config._apiBaseUrlAttemptIndex = 0;
  }

  const attemptIndex = getAttemptIndex(config);
  setActiveBaseUrlIndex(attemptIndex);
  config.baseURL = activeBaseUrl;

  const token = await AsyncStorage.getItem('token');
  if (token) {
    config.headers['x-auth-token'] = token;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    setActiveBaseUrlIndex(getAttemptIndex(response?.config));
    return response;
  },
  async (error) => {
    const config = error?.config;
    const shouldRetryOnNextBaseUrl = !error?.response && Boolean(config);

    if (!shouldRetryOnNextBaseUrl) {
      throw error;
    }

    const retryCount = getRetryCount(config);
    const startIndex = getStartIndex(config);
    const nextRetryCount = retryCount + 1;

    if (nextRetryCount >= baseUrlCandidates.length) {
      throw error;
    }

    const nextAttemptIndex = (startIndex + nextRetryCount) % baseUrlCandidates.length;

    setActiveBaseUrlIndex(nextAttemptIndex);
    config._apiBaseUrlRetryCount = nextRetryCount;
    config._apiBaseUrlAttemptIndex = nextAttemptIndex;
    config.baseURL = activeBaseUrl;

    return api.request(config);
  }
);

export async function storeToken(token) {
  await AsyncStorage.setItem('token', token);
}

export async function storeUser(userData) {
  await AsyncStorage.setItem('user', JSON.stringify(userData));
}

export async function getStoredUser() {
  const raw = await AsyncStorage.getItem('user');
  return raw ? JSON.parse(raw) : null;
}

export async function clearStoredToken() {
  await AsyncStorage.multiRemove(['token', 'user']);
}

export async function getStoredToken() {
  return AsyncStorage.getItem('token');
}

export default api;
