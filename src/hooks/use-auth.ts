
"use client";

import * as React from 'react';
import type { User } from 'firebase/auth';
import type { UserDbProfile } from '@/lib/types';

export interface AuthContextType {
  user: User | null;
  profile: UserDbProfile | null;
  loading: boolean;
  setProfile: (profile: UserDbProfile | null) => void;
}

export const AuthContext = React.createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
