
"use client";

import * as React from 'react';
import { onAuthStateChanged, getRedirectResult, type User, signOut } from 'firebase/auth';
import { usePathname, useRouter } from 'next/navigation';
import { auth, firebaseEnabled } from '@/lib/firebase';
import { AuthContext, type AuthContextType } from '@/hooks/use-auth';
import { getUserProfile, setUserProfile } from '@/lib/users';
import type { UserDbProfile } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [profile, setProfileState] = React.useState<UserDbProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const { toast } = useToast();
  const router = useRouter();
  const pathname = usePathname();

  const setProfile = React.useCallback((newProfile: UserDbProfile | null) => {
    setProfileState(newProfile);
  }, []);

  React.useEffect(() => {
    if (!firebaseEnabled || !auth) {
      // Mock user logic for environments without Firebase
      const mockUser = {
        uid: 'mock-user-id-123',
        displayName: 'Fan de Prueba',
        email: 'fan@example.com',
        photoURL: 'https://placehold.co/40x40.png',
      } as User;
      const mockProfile: UserDbProfile = {
        uid: mockUser.uid,
        username: 'fan_de_prueba',
        displayName: mockUser.displayName,
        email: mockUser.email,
        photoURL: mockUser.photoURL,
        role: 'admin',
        favoriteForumSlugs: ['futbol-general', 'river-plate'],
        usernameLastChanged: '2024-01-01T00:00:00.000Z',
        notificationPreferences: {
            likes: true,
            reposts: true,
            follows: true,
            mentions: true,
        },
      };
      setUser(mockUser);
      setProfile(mockProfile);
      setLoading(false);
      return;
    }

    const handleUser = async (user: User | null) => {
        if (user) {
            setUser(user);
            let userProfile = await getUserProfile(user.uid);
            
            if (userProfile?.isBanned) {
                toast({
                    variant: 'destructive',
                    title: 'Cuenta suspendida',
                    description: 'Tu cuenta ha sido suspendida. Contacta a soporte para más información.',
                    duration: 10000,
                });
                await signOut(auth);
                setUser(null);
                setProfileState(null);
                setLoading(false);
                router.push('/');
                return;
            }

            if (!userProfile) {
                // If the user exists in Auth but not in our DB (e.g., social login first time),
                // we need to create a profile. We'll redirect to setup to choose a username.
                if (pathname !== '/profile/setup' && pathname !== '/login') {
                    router.push('/profile/setup');
                }
            } else {
                setProfileState(userProfile);
                if (!userProfile.username && pathname !== '/profile/setup' && pathname !== '/login') {
                    // User exists but hasn't set a username yet
                    router.push('/profile/setup');
                }
            }
        } else {
            setUser(null);
            setProfileState(null);
        }
        setLoading(false);
    };

    const unsubscribe = onAuthStateChanged(auth, handleUser);
    
    getRedirectResult(auth)
      .then((result) => {
        if (result) {
          handleUser(result.user);
        }
      })
      .catch((error) => {
        if (error) {
          console.error("Firebase redirect result error:", error);
          toast({
            variant: "destructive",
            title: "Error de inicio de sesión",
            description: `No se pudo completar el inicio de sesión. Código: ${error.code}`,
          });
        }
      });

    return () => unsubscribe();
  }, [toast, setProfile, router, pathname]);


  const value = React.useMemo(() => ({
      user,
      profile,
      loading,
      setProfile
  }), [user, profile, loading, setProfile]);


  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
