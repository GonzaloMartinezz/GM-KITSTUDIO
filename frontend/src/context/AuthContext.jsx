import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { authAPI } from '../lib/api';

const AuthContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

// La tienda es pública y no necesita sesión: a un visitante anónimo NO le
// consultamos /auth/me (antes cada visita hacía 2 requests fallidas: /auth/me
// y el intento de refresh). Solo se consulta en /admin, /login, o si este
// navegador ya inició sesión antes (pista guardada en localStorage).
const SESSION_HINT = 'gm_has_session';
const setSessionHint = (on) => {
  try {
    if (on) localStorage.setItem(SESSION_HINT, '1');
    else localStorage.removeItem(SESSION_HINT);
  } catch {
    /* ignorar */
  }
};
const wantsSessionAtBoot = () => {
  try {
    return /^\/(admin|login)/.test(window.location.pathname) || localStorage.getItem(SESSION_HINT) === '1';
  } catch {
    return false;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(wantsSessionAtBoot); // true solo si vamos a consultar la sesión
  const [sessionChecked, setSessionChecked] = useState(false);
  const [authError, setAuthError] = useState('');
  const checkedRef = useRef(false);

  // Auto-login: recupera la sesión vía cookie httpOnly
  const loadMe = useCallback(async () => {
    try {
      const { data } = await authAPI.me();
      setUser(data);
      setSessionHint(true);
    } catch {
      setUser(null);
      setSessionHint(false);
    } finally {
      setLoading(false);
      setSessionChecked(true);
    }
  }, []);

  // Las pantallas que SÍ necesitan sesión (admin, login) la piden con esto.
  const ensureSession = useCallback(() => {
    if (checkedRef.current) return;
    checkedRef.current = true;
    setLoading(true);
    loadMe();
  }, [loadMe]);

  useEffect(() => {
    if (wantsSessionAtBoot()) ensureSession();
  }, [ensureSession]);

  const clearError = () => setAuthError('');

  const login = async ({ email, password, rememberMe }) => {
    setAuthError('');
    try {
      const { data } = await authAPI.login({ email, password, rememberMe });
      setUser(data);
      setSessionHint(true);
      setSessionChecked(true);
      checkedRef.current = true;
      return { ok: true, user: data };
    } catch (err) {
      const message = err.response?.data?.message || 'No se pudo iniciar sesión.';
      setAuthError(message);
      return { ok: false, message };
    }
  };

  const register = async ({ name, email, password, phone, clinicName, address }) => {
    setAuthError('');
    try {
      const { data } = await authAPI.register({ name, email, password, phone, clinicName, address });
      setUser(data);
      setSessionHint(true);
      setSessionChecked(true);
      checkedRef.current = true;
      return { ok: true, user: data };
    } catch (err) {
      const message = err.response?.data?.message || 'No se pudo crear la cuenta.';
      setAuthError(message);
      return { ok: false, message };
    }
  };

  const googleLogin = async (credential) => {
    setAuthError('');
    try {
      const { data } = await authAPI.google(credential);
      setUser(data);
      setSessionHint(true);
      setSessionChecked(true);
      checkedRef.current = true;
      return { ok: true, user: data };
    } catch (err) {
      const message = err.response?.data?.message || 'No se pudo iniciar sesión con Google.';
      setAuthError(message);
      return { ok: false, message };
    }
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // Ignorar: igual limpiamos el estado local
    }
    setUser(null);
    setSessionHint(false);
  };

  const value = {
    user,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    loading,
    sessionChecked,
    ensureSession,
    authError,
    clearError,
    login,
    register,
    googleLogin,
    logout,
    refetchUser: loadMe,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
