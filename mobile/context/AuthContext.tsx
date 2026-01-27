import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { API_URL } from '../constants/Config';

const USER_STORAGE_KEY = '@human_benchmark_user';
const TOKEN_STORAGE_KEY = '@human_benchmark_token';

interface AuthContextType {
  user: string | null;
  isLoading: boolean;
  isInitialized: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  signUp: (username: string, email: string, password: string) => Promise<void>;
  getAuthHeaders: () => Promise<Record<string, string>>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper function to fetch with timeout
const fetchWithTimeout = async (url: string, options: RequestInit, timeout = 10000): Promise<Response> => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(id);
    return response;
  } catch (error: any) {
    clearTimeout(id);
    if (error.name === 'AbortError') {
      throw new Error('Server is not responding. Please make sure the server is running.');
    }
    throw new Error('Cannot connect to server. Please check your network connection.');
  }
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load persisted user session on mount
  useEffect(() => {
    const loadStoredUser = async () => {
      try {
        const storedUser = await AsyncStorage.getItem(USER_STORAGE_KEY);
        const storedToken = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
        // Only restore session if both username and token exist
        if (storedUser && storedToken) {
          setUser(storedUser);
        }
      } catch (error) {
        console.error('Failed to load stored user session:', error);
      } finally {
        setIsInitialized(true);
      }
    };
    loadStoredUser();
  }, []);

  const signIn = async (username: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await fetchWithTimeout(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (response.ok) {
        // Store both token and username
        await AsyncStorage.setItem(TOKEN_STORAGE_KEY, data.token);
        await AsyncStorage.setItem(USER_STORAGE_KEY, data.username);
        setUser(data.username);
      } else {
        throw new Error(data.error || 'Login failed');
      }
    } catch (e: any) {
      console.error('Failed to sign in', e);
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  const signUp = async (username: string, email: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await fetchWithTimeout(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        // Store both token and username from registration
        await AsyncStorage.setItem(TOKEN_STORAGE_KEY, data.token);
        await AsyncStorage.setItem(USER_STORAGE_KEY, data.username);
        setUser(data.username);
      } else {
        throw new Error(data.error || 'Registration failed');
      }
    } catch (e: any) {
      console.error('Failed to sign up', e);
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    try {
      await AsyncStorage.removeItem(USER_STORAGE_KEY);
      await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear stored user session:', error);
    }
    setUser(null);
  };

  /**
   * Get authorization headers with JWT token
   * @returns Headers object with Authorization Bearer token
   */
  const getAuthHeaders = async (): Promise<Record<string, string>> => {
    const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      throw new Error('No authentication token found');
    }
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, isInitialized, signIn, signOut, signUp, getAuthHeaders }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

