import { createContext } from 'react';
import type { SigninPayload, SignupPayload, User } from '../types/auth';

export interface AuthContextValue {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  signIn: (payload: SigninPayload) => Promise<User>;
  signUp: (payload: SignupPayload) => Promise<User>;
  refreshUser: () => Promise<User>;
  signOut: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
