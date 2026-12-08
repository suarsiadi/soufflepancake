import { createContext, useContext, useMemo, useState } from 'react';
import api from '../api';

const AuthContext = createContext(null);
const storedUser = () => {
  try {
    return JSON.parse(localStorage.getItem('souffle_user') || 'null');
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(storedUser);

  const signIn = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    localStorage.setItem('souffle_token', data.token);
    localStorage.setItem('souffle_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const signOut = () => {
    localStorage.removeItem('souffle_token');
    localStorage.removeItem('souffle_user');
    setUser(null);
  };

  const value = useMemo(() => ({ user, signIn, signOut }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  return context;
}
