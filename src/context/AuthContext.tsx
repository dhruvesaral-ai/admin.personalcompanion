import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  api,
  clearStoredTokens,
  getStoredTokens,
  registerAuthExpiredHandler,
  setStoredTokens,
} from '../lib/api';
import type { OtpChannel, SendOtpResponse, User } from '../types/api';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  sendOtp: (channel: OtpChannel, target: string) => Promise<SendOtpResponse>;
  verifyOtp: (channel: OtpChannel, target: string, otp: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const handleSessionExpired = useCallback(() => {
    clearStoredTokens();
    setUser(null);
  }, []);

  useEffect(() => {
    registerAuthExpiredHandler(handleSessionExpired);
  }, [handleSessionExpired]);

  const refreshMe = useCallback(async () => {
    const { accessToken, refreshToken } = getStoredTokens();
    if (!accessToken && !refreshToken) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const profile = await api.auth.me();
      if (profile.role !== 'ADMIN') {
        clearStoredTokens();
        setUser(null);
      } else {
        setUser(profile);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  const sendOtp = useCallback((channel: OtpChannel, target: string) => {
    return api.auth.sendOtp(channel, target);
  }, []);

  const verifyOtp = useCallback(async (channel: OtpChannel, target: string, otp: string) => {
    const result = await api.auth.verifyOtp(channel, target, otp);
    if (result.user.role !== 'ADMIN') {
      clearStoredTokens();
      setUser(null);
      throw new Error(
        'This account does not have admin access. Ask a database administrator to set role to ADMIN.',
      );
    }
    setStoredTokens(result.accessToken, result.refreshToken);
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    const { refreshToken } = getStoredTokens();
    try {
      await api.auth.logout(refreshToken);
    } catch {
      // Ignore logout network error and clear local tokens
    }
    clearStoredTokens();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, sendOtp, verifyOtp, logout, refreshMe }),
    [user, isLoading, sendOtp, verifyOtp, logout, refreshMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
