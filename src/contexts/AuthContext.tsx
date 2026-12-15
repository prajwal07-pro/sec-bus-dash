import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { COLLECTIONS } from '@/schema/constants';
import type { RegistrationData } from '@/types/registration';

interface PersonnelAuth {
  activeUser: RegistrationData | null;
  authLoading: boolean;
  authError: string | null;
  setAuthError: (error: string | null) => void;
}
const Context = createContext<PersonnelAuth | null>(null);
export function usePersonnelAuth(): PersonnelAuth {
  const value = useContext(Context);
  if (!value) throw new Error('Personnel AuthProvider is missing');
  return value;
}
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [activeUser, setActiveUser] = useState<RegistrationData | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const unsub = onAuthStateChanged(auth, async fbUser => {
      if (!fbUser) { if (alive) { setActiveUser(null); setAuthLoading(false); } return; }
      try {
        const snap = await getDoc(doc(db, COLLECTIONS.USERS, fbUser.uid));
        if (!snap.exists()) {
          if (alive) { setActiveUser(null); setAuthError('Personnel profile missing. Complete registration or contact an administrator.'); }
          return;
        }
        const data = snap.data();
        if (data.role !== 'guard' && data.role !== 'driver') throw new Error(`Access denied for role "${data.role}".`);
        if (data.accountStatus !== 'active') throw new Error(`Account is ${data.accountStatus || 'pending approval'}. Approval required before sign in.`);
        if (alive) {
          setAuthError(null);
          setActiveUser({ uid: fbUser.uid, name: data.name || data.full_name || 'Personnel', email: data.email || fbUser.email || '', role: data.role, hasBiometric: Boolean(data.hasBiometric), accountStatus: data.accountStatus, isAuthorized: true });
        }
      } catch (error) {
        await signOut(auth);
        if (alive) { setActiveUser(null); setAuthError(error instanceof Error ? error.message : 'Could not load personnel profile.'); }
      } finally { if (alive) setAuthLoading(false); }
    });
    return () => { alive = false; unsub(); };
  }, []);
  return <Context.Provider value={{ activeUser, authLoading, authError, setAuthError }}>{children}</Context.Provider>;
}
