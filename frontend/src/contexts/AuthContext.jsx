import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, requestFCMToken, db } from '../firebase';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);          // Firebase user
  const [profile, setProfile] = useState(null);    // SQLite user profile
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const res = await api.get('/auth/me');
          setProfile(res.data);
          setRole(res.data.role);
          // Update FCM token
          const fcmToken = await requestFCMToken();
          if (fcmToken) {
            await api.put('/users/me', { fcm_token: fcmToken }).catch(() => {});
          }
        } catch {
          setProfile(null);
          setRole(null);
        }
      } else {
        setProfile(null);
        setRole(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const login = (email, password) => signInWithEmailAndPassword(auth, email, password);

  const loginWithGoogle = async (provider) => {
    const result = await signInWithPopup(auth, provider);
    return result;
  };

  const register = async (email, password, fullName, selectedRole) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const token = await cred.user.getIdToken();
    await api.post('/auth/register', {
      firebase_uid: cred.user.uid,
      email,
      full_name: fullName,
      role: selectedRole,
    });
    return cred;
  };

  const registerWithGoogle = async (googleResult, fullName, selectedRole) => {
    const user = googleResult.user;
    await api.post('/auth/register', {
      firebase_uid: user.uid,
      email: user.email,
      full_name: fullName || user.displayName,
      role: selectedRole,
    });
  };

  const logout = () => signOut(auth);

  const value = { user, profile, role, loading, login, loginWithGoogle, register, registerWithGoogle, logout, setProfile };
  return <AuthContext.Provider value={value}>{!loading && children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
