import React, { createContext, useContext, useState } from 'react';
import { User, Role } from '../types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: false,
  isAdmin: true,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user] = useState<User>({
    id: 'local-user',
    email: '',
    role: 'admin',
    name: 'Local Admin',
  });

  return (
    <AuthContext.Provider value={{ user, loading: false, isAdmin: true }}>
      {children}
    </AuthContext.Provider>
  );
};
