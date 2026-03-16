import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  apiLogin, apiPinLogin, apiSignup, apiGetMe, apiUpdateProfile,
  saveToken, clearToken, hasToken,
  type ApiUser,
} from '@/lib/api';

interface AuthContextType {
  user: ApiUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  pinLogin: (email: string, pin: string) => Promise<void>;
  signup: (name: string, email: string, password: string, pin: string) => Promise<void>;
  updateProfile: (data: { name?: string; pin?: string; oldPassword?: string; newPassword?: string }) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (hasToken()) {
      apiGetMe()
        .then(({ user }) => setUser(user))
        .catch(() => clearToken())
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { token, user } = await apiLogin(email, password);
    saveToken(token);
    setUser(user);
  }, []);

  const pinLogin = useCallback(async (email: string, pin: string) => {
    const { token, user } = await apiPinLogin(email, pin);
    saveToken(token);
    setUser(user);
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string, pin: string) => {
    const { token, user } = await apiSignup(name, email, password, pin);
    saveToken(token);
    setUser(user);
  }, []);

  const updateProfile = useCallback(async (data: Parameters<typeof apiUpdateProfile>[0]) => {
    const { user } = await apiUpdateProfile(data);
    setUser(user);
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{
      user, loading,
      login, pinLogin, signup, updateProfile, logout,
      isAuthenticated: !!user,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
