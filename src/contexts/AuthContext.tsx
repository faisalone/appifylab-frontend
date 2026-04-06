"use client";

import axios from "axios";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api, clearAccessToken, setAccessToken } from "@/lib/api";

export interface AuthUser {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  username: string;
  email: string;
  profile_image_url?: string | null;
  created_at?: string;
}

type LoginPayload = {
  email: string;
  password: string;
};

type RegisterPayload = {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  password_confirmation: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  authorizedRequest: <T>(requestFn: () => Promise<T>) => Promise<T>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function extractAuthPayload(data: unknown): { user: AuthUser; accessToken: string } {
  const payload = data as {
    user?: AuthUser;
    access_token?: string;
  };

  if (!payload?.user || !payload?.access_token) {
    throw new Error("Malformed authentication response.");
  }

  return {
    user: payload.user,
    accessToken: payload.access_token,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const applyAuthData = useCallback((data: unknown) => {
    const { user: nextUser, accessToken } = extractAuthPayload(data);
    setAccessToken(accessToken);
    setUser(nextUser);
  }, []);

  const refreshSession = useCallback(async () => {
    const response = await api.post("/auth/refresh");
    applyAuthData(response.data?.data);
  }, [applyAuthData]);

  useEffect(() => {
    let mounted = true;

    const bootstrap = async () => {
      try {
        await refreshSession();
      } catch {
        clearAccessToken();

        if (mounted) {
          setUser(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    void bootstrap();

    return () => {
      mounted = false;
    };
  }, [refreshSession]);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const response = await api.post("/auth/login", payload);
      applyAuthData(response.data?.data);
    },
    [applyAuthData],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const response = await api.post("/auth/register", payload);
      applyAuthData(response.data?.data);
    },
    [applyAuthData],
  );

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Always clear local auth state even if logout request fails.
    } finally {
      clearAccessToken();
      setUser(null);
    }
  }, []);

  const authorizedRequest = useCallback(
    async <T,>(requestFn: () => Promise<T>): Promise<T> => {
      try {
        return await requestFn();
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          await refreshSession();
          return await requestFn();
        }

        throw error;
      }
    },
    [refreshSession],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      authorizedRequest,
    }),
    [authorizedRequest, loading, login, logout, register, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }

  return context;
}
