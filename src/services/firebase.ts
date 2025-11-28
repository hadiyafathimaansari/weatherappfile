import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { getDatabase, ref, set, get, push } from 'firebase/database';
import { firebaseConfig } from '../config/firebase';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const database = getDatabase(app);
export const googleProvider = new GoogleAuthProvider();

export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  createdAt: string;
  lastLoginAt: string;
  preferences: {
    units: 'metric' | 'imperial';
    defaultLocation?: {
      name: string;
      lat: number;
      lon: number;
    };
  };
}

export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    await saveUserToDatabase(result.user);
    return result.user;
  } catch (error) {
    throw error;
  }
};

export const signUpWithEmail = async (email: string, password: string, displayName: string) => {
  try {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await saveUserToDatabase(result.user, displayName);
    return result.user;
  } catch (error) {
    throw error;
  }
};

export const signInWithEmail = async (email: string, password: string) => {
  try {
    const result = await signInWithEmailAndPassword(auth, email, password);
    await updateLastLogin(result.user.uid);
    return result.user;
  } catch (error) {
    throw error;
  }
};

export const logout = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    throw error;
  }
};

const saveUserToDatabase = async (user: any, displayName?: string) => {
  const userRef = ref(database, `users/${user.uid}`);
  const snapshot = await get(userRef);
  
  const userData: User = {
    uid: user.uid,
    email: user.email,
    displayName: displayName || user.displayName || user.email.split('@')[0],
    photoURL: user.photoURL,
    createdAt: snapshot.exists() ? snapshot.val().createdAt : new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    preferences: {
      units: 'metric',
      ...snapshot.val()?.preferences
    }
  };
  
  await set(userRef, userData);
};

const updateLastLogin = async (uid: string) => {
  const userRef = ref(database, `users/${uid}/lastLoginAt`);
  await set(userRef, new Date().toISOString());
};

export const onAuthChange = (callback: (user: any) => void) => {
  return onAuthStateChanged(auth, callback);
};