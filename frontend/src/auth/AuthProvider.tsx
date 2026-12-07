import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { ApiError, getMe, signin, signup } from '../api/authApi';
import type {
  AuthResponse,
  SigninPayload,
  SignupPayload,
  User,
} from '../types/auth';
import { AuthContext } from './auth-context';

const TOKEN_STORAGE_KEY = 'auth_access_token';

function readStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted browser contexts.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    readStoredToken(),
  );
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    Boolean(readStoredToken()),
  );

  const signOut = useCallback(() => {
    writeStoredToken(null);
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    if (!accessToken) {
      setIsLoading(false);
      return;
    }

    // If user is already hydrated for the current token (e.g. right after signin/signup),
    // skip redundant mount work unless we booted from a persisted token.
    if (user) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    getMe(accessToken)
      .then((me) => {
        if (!cancelled) {
          setUser(me);
        }
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        if (error instanceof ApiError && error.statusCode === 401) {
          signOut();
        } else {
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [accessToken, user, signOut]);

  const applyAuthResult = useCallback((result: AuthResponse): User => {
    writeStoredToken(result.accessToken);
    setAccessToken(result.accessToken);
    setUser(result.user);
    setIsLoading(false);
    return result.user;
  }, []);

  const signIn = useCallback(
    async (payload: SigninPayload): Promise<User> => {
      const result = await signin({
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
      });
      return applyAuthResult(result);
    },
    [applyAuthResult],
  );

  const signUp = useCallback(
    async (payload: SignupPayload): Promise<User> => {
      const result = await signup({
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
      });
      return applyAuthResult(result);
    },
    [applyAuthResult],
  );

  const refreshUser = useCallback(async (): Promise<User> => {
    if (!accessToken) {
      throw new ApiError(401, ['Missing access token']);
    }

    try {
      const freshUser = await getMe(accessToken);
      setUser(freshUser);
      return freshUser;
    } catch (error: unknown) {
      if (error instanceof ApiError && error.statusCode === 401) {
        signOut();
      }
      throw error;
    }
  }, [accessToken, signOut]);

  const value = useMemo(
    () => ({
      user,
      accessToken,
      isLoading,
      signIn,
      signUp,
      refreshUser,
      signOut,
    }),
    [user, accessToken, isLoading, signIn, signUp, refreshUser, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
