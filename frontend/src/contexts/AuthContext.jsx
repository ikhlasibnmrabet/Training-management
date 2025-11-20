import React, { createContext, useContext, useState,useEffect } from 'react';

const AuthContext = createContext();
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

console.log('API_BASE utilisée :', API_BASE_URL);
export const AuthProvider = ({ children }) => {
  console.log('API_BASE_URL:', API_BASE_URL);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  useEffect(() => {
    fetch(`${API_BASE_URL}/api/me`, { credentials: 'include' })
      .then(res => {
        if (!res.ok) throw new Error('Non authentifié');
        return res.json();
      })
      .then(data => {
        setUser(data);
        setIsAuthenticated(true);
      })
      .catch(() => {
        setUser(null);
        setIsAuthenticated(false);
      });
  }, []);
  // Nouvelle version : login via fetch vers Express
  const login = async (username, password) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: username, password }),
        credentials: 'include',
      });

      if (!res.ok) {
        setIsAuthenticated(false);
        setUser(null);
        return null;
      }

      const data = await res.json();
      setIsAuthenticated(true);
      setUser(data);
      return data;
    } catch (error) {
      console.error('Erreur login fetch:', error);
      setIsAuthenticated(false);
      setUser(null);
      return null;
    }
  };

  const logout = async () => {
    await fetch(`${API_BASE_URL}/api/logout`, {
      method: 'POST',
      credentials: 'include',
    });
    setIsAuthenticated(false);
    setUser(null);
  };  

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
