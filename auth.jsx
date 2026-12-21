import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { setUnauthorizedHandler } from './api';

const AuthContext = createContext(null);

// Reads the email out of the JWT payload (the middle part) only to show it in the header.
export function emailFromToken(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).sub || '';
  } catch {
    return '';
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));

  const signIn = useCallback((t) => {
    localStorage.setItem('token', t);
    setToken(t);
  }, []);
  const signOut = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(signOut);
  }, [signOut]);

  return (
    <AuthContext.Provider value={{ token, email: token ? emailFromToken(token) : '', signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
