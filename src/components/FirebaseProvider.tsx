import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from '../lib/firebase';

const BOOTSTRAP_ADMIN_EMAIL = 'deepakkrkewat42@gmail.com';

interface FirebaseAuthContextValue {
  authReady: boolean;
  user: User | null;
  isAdminUser: boolean;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue>({
  authReady: false,
  user: null,
  isAdminUser: false,
});

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdminUser, setIsAdminUser] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser || !nextUser.emailVerified) {
        setIsAdminUser(false);
        setAuthReady(true);
        return;
      }

      if (nextUser.email === BOOTSTRAP_ADMIN_EMAIL) {
        setIsAdminUser(true);
        setAuthReady(true);
        return;
      }

      const adminPath = `admins/${nextUser.uid}`;
      try {
        const snap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdminUser(snap.exists());
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, adminPath);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  return (
    <FirebaseAuthContext.Provider value={{ authReady, user, isAdminUser }}>
      {children}
    </FirebaseAuthContext.Provider>
  );
}

export function useFirebaseAuth() {
  return useContext(FirebaseAuthContext);
}
