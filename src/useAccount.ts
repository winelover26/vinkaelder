import type { User } from '@supabase/supabase-js';
import type { SQLiteDatabase } from 'expo-sqlite';
import Storage from 'expo-sqlite/kv-store';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import * as cloud from './cloud';
import { getWines } from './db';
import { t } from './i18n';
import { resetSync, syncWines } from './sync';

export type SyncStatus = 'idle' | 'syncing' | 'error';

/** Hvilken konto vinene på telefonen sidst blev synkroniseret med. */
const OWNER_KEY = 'syncUserId';

async function askAddWines() {
  // Vent, til login-arket er lukket. Ellers forsvinder spørgsmålet sammen med det på iPhone.
  await new Promise((resolve) => setTimeout(resolve, 900));
  return new Promise<boolean>((resolve) => {
    Alert.alert(t.account.otherTitle, t.account.otherText, [
      { text: t.account.otherCancel, style: 'cancel', onPress: () => resolve(false) },
      { text: t.account.otherAdd, onPress: () => resolve(true) },
    ], { cancelable: false });
  });
}

/** Holder styr på login og synkroniserer ved start, når appen åbnes igen, og når noget er ændret. */
export function useAccount(db: SQLiteDatabase, onPulled: () => Promise<void>) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<SyncStatus>('idle');
  const running = useRef<Promise<void> | null>(null);
  const again = useRef(false);

  useEffect(() => {
    const listener = cloud.supabase?.auth.onAuthStateChange((_event, session) => {
      const next = session?.user ?? null;
      setUser((prev) => (prev?.id === next?.id ? prev : next));
    });
    return () => listener?.data.subscription.unsubscribe();
  }, []);

  const sync = useCallback(async () => {
    if (!user) return;
    if (running.current) {
      again.current = true; // Noget er ændret undervejs: tag en runde mere bagefter.
      return running.current;
    }
    const run = async () => {
      setStatus('syncing');
      try {
        const owner = Storage.getItemSync(OWNER_KEY);
        if (owner && owner !== user.id) {
          if ((await getWines(db)).length > 0 && !(await askAddWines())) {
            await cloud.signOut();
            setStatus('idle');
            return;
          }
          await resetSync(db);
        }
        Storage.setItemSync(OWNER_KEY, user.id);
        do {
          again.current = false;
          if (await syncWines(db, cloud.remoteFor(user.id))) await onPulled();
        } while (again.current);
        setStatus('idle');
      } catch (e) {
        console.warn('Synkronisering mislykkedes:', e);
        setStatus('error');
      }
    };
    running.current = run().finally(() => { running.current = null; });
    return running.current;
  }, [db, user, onPulled]);

  useEffect(() => {
    sync();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        cloud.supabase?.auth.startAutoRefresh();
        sync();
      } else {
        cloud.supabase?.auth.stopAutoRefresh();
      }
    });
    return () => listener.remove();
  }, [sync]);

  /** Vinene bliver på telefonen. */
  const signOut = useCallback(async () => {
    await sync(); // Få det sidste med. Uden net bliver det sendt ved næste login.
    await cloud.signOut();
    setStatus('idle');
  }, [sync]);

  /** Vinene bliver på telefonen, men slettes fra skyen. */
  const deleteAccount = useCallback(async () => {
    if (!user) return false;
    await running.current;
    if (!(await cloud.deleteAccount(user))) return false;
    Storage.removeItemSync(OWNER_KEY);
    await resetSync(db);
    setStatus('idle');
    return true;
  }, [db, user]);

  return { user, status, sync, signOut, deleteAccount };
}

export type Account = ReturnType<typeof useAccount>;
