import React, { createContext, useContext, useEffect, useState } from 'react';
import { Artisan, LanguageCode, User } from '../types';
import { apiFetch } from '../lib/api';

interface AuthContextValue {
  user: User | null;
  artisanProfile: Artisan | null;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  login: (email: string, password: string, role?: 'seller' | 'buyer' | 'artisan' | 'admin') => Promise<void>;
  register: (payload: {
    name: string;
    phone?: string;
    email: string;
    password: string;
    role: 'buyer' | 'artisan';
    language: LanguageCode;
  }) => Promise<User>;
  quickSwitchDemo: (role: 'buyer' | 'artisan' | 'admin') => Promise<void>;
  refreshArtisanProfile: () => Promise<void>;
  updateArtisanProfileState: (profile: Artisan) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const STORAGE_KEY = 'kalasetu_auth_v1';
const LANG_STORAGE_KEY = 'kalasetu_lang_v1';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [artisanProfile, setArtisanProfile] = useState<Artisan | null>(null);
  const [language, setLanguage] = useState<LanguageCode>(() => {
    try {
      const savedLang = localStorage.getItem(LANG_STORAGE_KEY) as LanguageCode | null;
      if (savedLang && ['en', 'kn', 'hi', 'ta', 'te'].includes(savedLang)) {
        return savedLang;
      }
    } catch {
      // ignore
    }
    return 'en';
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.user) setUser(parsed.user);
        if (parsed.artisanProfile) setArtisanProfile(parsed.artisanProfile);
        if (!localStorage.getItem(LANG_STORAGE_KEY) && parsed.language) {
          setLanguage(parsed.language);
        }
      }
    } catch {
      // ignore corrupted storage
    }
  }, []);

  const persist = (nextUser: User | null, nextArtisan: Artisan | null, nextLang: LanguageCode) => {
    localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ user: nextUser, artisanProfile: nextArtisan, language: nextLang })
    );
  };

  const login = async (
    email: string,
    password: string,
    role?: 'seller' | 'buyer' | 'artisan' | 'admin'
  ) => {
    const data = await apiFetch<{ user: User; artisanProfile: Artisan | null }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, role }),
    });
    setUser(data.user);
    setArtisanProfile(data.artisanProfile);
    // Keep the user's currently chosen global language across the whole project
    const nextLang = language || data.user.language || 'en';
    setLanguage(nextLang);
    persist(data.user, data.artisanProfile, nextLang);
  };

  const register = async (payload: {
    name: string;
    phone?: string;
    email: string;
    password: string;
    role: 'buyer' | 'artisan';
    language: LanguageCode;
  }) => {
    const data = await apiFetch<{ user: User; artisanProfile: Artisan | null }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setUser(data.user);
    setArtisanProfile(data.artisanProfile);
    setLanguage(payload.language);
    persist(data.user, data.artisanProfile, payload.language);
    return data.user;
  };

  const quickSwitchDemo = async (role: 'buyer' | 'artisan' | 'admin') => {
    const emailMap = {
      buyer: 'buyer@kalasetu.in',
      artisan: 'artisan@kalasetu.in',
      admin: 'admin@kalasetu.in',
    };
    await login(emailMap[role], 'kalasetu123');
  };

  const refreshArtisanProfile = async () => {
    if (!user || user.role !== 'artisan') return;
    const found = await apiFetch<Artisan>(`/api/artisans/me?user_id=${user.id}`);
    setArtisanProfile(found);
    persist(user, found, language);
  };

  const updateArtisanProfileState = (profile: Artisan) => {
    setArtisanProfile(profile);
    persist(user, profile, language);
  };

  const handleSetLanguage = (lang: LanguageCode) => {
    setLanguage(lang);
    persist(user, artisanProfile, lang);
  };

  const logout = () => {
    setUser(null);
    setArtisanProfile(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        artisanProfile,
        language,
        setLanguage: handleSetLanguage,
        login,
        register,
        quickSwitchDemo,
        refreshArtisanProfile,
        updateArtisanProfileState,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
