import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export type UserRole = 'ADMIN' | 'EMPLOYEE';
export interface AuthUser { email: string; role: UserRole; name: string; projectCode?: string }

interface AuthContextValue {
  user: AuthUser | null;
  login: (email: string, password: string, role: UserRole) => boolean;
  logout: () => void;
}

const storageKey = 'seatops.poc-user';
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try { return JSON.parse(sessionStorage.getItem(storageKey) ?? 'null'); } catch { return null; }
  });
  const value = useMemo<AuthContextValue>(() => ({
    user,
    login(email, password, role) {
      const normalized = email.trim().toLowerCase();
      const employee = normalized === 'kumar@gmail.com' && password === '123456'
        ? { name: 'Kumar', projectCode: 'CITI' }
        : normalized === 'john@gmail.com' && password === 'qwerty'
          ? { name: 'Employee 1', projectCode: 'CALIBO' }
          : undefined;
      const authenticated = role === 'ADMIN'
        ? normalized === 'admin@gmail.com' && password === '1234'
        : !!employee;
      if (!authenticated) return false;
      const next: AuthUser = role === 'ADMIN'
        ? { email: normalized, role, name: 'Facility Admin' }
        : { email: normalized, role, name: employee!.name, projectCode: employee!.projectCode };
      sessionStorage.setItem(storageKey, JSON.stringify(next)); setUser(next); return true;
    },
    logout() { sessionStorage.removeItem(storageKey); setUser(null); },
  }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
