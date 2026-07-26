import AsyncStorage from '@react-native-async-storage/async-storage';

import { API_URL } from './config';

import type { Session, User } from '@billow/types';

export type { User, Session };

// Auth is proxied through the Fastify API server at /api/auth/*
const AUTH_BASE_URL = `${API_URL}/api/auth`;

// Storage keys
const STORAGE_KEYS = {
  USER: 'billow_auth_user',
  TOKEN: 'auth_token',
};

// Better Auth API endpoints
const AUTH_ENDPOINTS = {
  SIGN_IN_EMAIL: `${AUTH_BASE_URL}/sign-in/email`,
  SIGN_UP_EMAIL: `${AUTH_BASE_URL}/sign-up/email`,
  SIGN_OUT: `${AUTH_BASE_URL}/sign-out`,
  SESSION: `${AUTH_BASE_URL}/get-session`,
};

// Helper to make authenticated requests with timeout
async function authRequest<T>(
  url: string,
  options?: RequestInit
): Promise<T | null> {
  const token = await AsyncStorage.getItem(STORAGE_KEYS.TOKEN);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10_000);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        ...headers,
        ...(options?.headers as Record<string, string> | undefined),
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error((errorData as { message?: string }).message || 'Request failed');
    }

    // Handle 204 No Content
    if (response.status === 204) {
      return null;
    }

    return response.json();
  } catch (error) {
    if (error instanceof Error) throw error;
    throw new Error('Unknown error');
  } finally {
    clearTimeout(timeoutId);
  }
}

// Better Auth sign-in response shape
type SignInResponse = {
  token: string;
  user: User;
  redirect?: boolean;
};

// Better Auth sign-up response shape
type SignUpResponse = {
  token: string;
  user: User;
};

// Better Auth get-session response shape
type GetSessionResponse = {
  session: Session;
  user: User;
};

// Sign in with email and password
export async function signIn(email: string, password: string): Promise<{ user: User; token: string }> {
  const response = await authRequest<SignInResponse>(AUTH_ENDPOINTS.SIGN_IN_EMAIL, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  if (!response?.token || !response?.user) {
    throw new Error('Sign in failed');
  }

  const { user, token } = response;

  // Store session data
  await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  await AsyncStorage.setItem(STORAGE_KEYS.TOKEN, token);

  return { user, token };
}

// Sign up with email and password
export async function signUp(name: string, email: string, password: string): Promise<{ user: User; token: string }> {
  const response = await authRequest<SignUpResponse>(AUTH_ENDPOINTS.SIGN_UP_EMAIL, {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });

  if (!response?.token || !response?.user) {
    throw new Error('Sign up failed');
  }

  const { user, token } = response;

  // Store session data
  await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  await AsyncStorage.setItem(STORAGE_KEYS.TOKEN, token);

  return { user, token };
}

// Sign out
export async function signOut(): Promise<void> {
  try {
    await authRequest(AUTH_ENDPOINTS.SIGN_OUT, { method: 'POST' });
  } catch {
    // Ignore errors during sign out
  } finally {
    // Clear local storage
    await AsyncStorage.multiRemove([STORAGE_KEYS.USER, STORAGE_KEYS.TOKEN]);
  }
}

// Get current session
export async function getSession(): Promise<{ user: User; session: Session } | null> {
  try {
    // Try to get session from server first
    const response = await authRequest<GetSessionResponse>(AUTH_ENDPOINTS.SESSION);

    if (response?.user && response?.session) {
      // Update local storage
      await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(response.user));
      await AsyncStorage.setItem(STORAGE_KEYS.TOKEN, response.session.token);
      return { user: response.user, session: response.session };
    }

    // Fall back to local storage
    const userStr = await AsyncStorage.getItem(STORAGE_KEYS.USER);
    const token = await AsyncStorage.getItem(STORAGE_KEYS.TOKEN);

    if (userStr && token) {
      return {
        user: JSON.parse(userStr),
        session: { token } as Session,
      };
    }

    return null;
  } catch {
    // On error, try local storage
    const userStr = await AsyncStorage.getItem(STORAGE_KEYS.USER);
    const token = await AsyncStorage.getItem(STORAGE_KEYS.TOKEN);

    if (userStr && token) {
      return {
        user: JSON.parse(userStr),
        session: { token } as Session,
      };
    }

    return null;
  }
}

// Get stored user without server call
export async function getStoredUser(): Promise<User | null> {
  try {
    const userStr = await AsyncStorage.getItem(STORAGE_KEYS.USER);
    return userStr ? JSON.parse(userStr) : null;
  } catch {
    return null;
  }
}

// Get stored token
export async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(STORAGE_KEYS.TOKEN);
}
