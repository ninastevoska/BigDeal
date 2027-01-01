import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { AppState } from 'react-native';

import {
  notificationRepository,
} from '@/data/repositories/notificationRepository';

import {
  useAuthSession,
} from '@/shared/hooks/useAuthSession';


type NotificationContextValue = {
  userId: string | null;
  unreadCount: number;
  revision: number;
  refresh: () => void;
};

type NotificationSnapshot = {
  userId: string;
  unreadCount: number;
  revision: number;
};

const NotificationContext =
  createContext<NotificationContextValue | null>(null);


export function NotificationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = useAuthSession();

  const userId = user?.id ?? null;

  const [snapshot, setSnapshot] =
    useState<NotificationSnapshot | null>(null);

  const refreshRef = useRef<{
    userId: string;
    run: () => void;
  } | null>(null);


  useEffect(() => {
    if (!userId) return;

    let active = true;
    let requestVersion = 0;

    let refreshTimer:
      ReturnType<typeof setTimeout> | null = null;


    async function loadUnreadCount() {
      const version = ++requestVersion;

      try {
        const unreadCount =
          await notificationRepository.getUnreadCount(userId!);

        if (!active || version !== requestVersion) {
          return;
        }

        setSnapshot(previous => ({
          userId: userId!,
          unreadCount,
          revision:
            previous?.userId === userId
              ? previous.revision
              : 0,
        }));

      } catch {
        // Ob začasni napaki ohranimo zadnjo znano vrednost.
      }
    }


    function scheduleRefresh() {
      if (!active) return;

      // Zastareli rezultati prejšnjih zahtev se ne upoštevajo.
      requestVersion++;

      if (refreshTimer !== null) {
        clearTimeout(refreshTimer);
      }

      // Več zaporednih dogodkov združimo v eno osvežitev.
      refreshTimer = setTimeout(() => {
        if (!active) return;

        setSnapshot(previous => ({
          userId: userId!,
          unreadCount:
            previous?.userId === userId
              ? previous.unreadCount
              : 0,
          revision:
            previous?.userId === userId
              ? previous.revision + 1
              : 1,
        }));

        void loadUnreadCount();
      }, 150);
    }


    refreshRef.current = {
      userId,
      run: scheduleRefresh,
    };

    void loadUnreadCount();

    const unsubscribe =
      notificationRepository.subscribe(
        userId,
        scheduleRefresh
      );

    // Ob vrnitvi v aplikacijo ponovno preverimo stanje.
    const appStateSubscription = AppState.addEventListener(
      'change',
      state => {
        if (state === 'active') {
          scheduleRefresh();
        }
      }
    );


    return () => {
      active = false;

      if (refreshTimer !== null) {
        clearTimeout(refreshTimer);
      }

      unsubscribe();
      appStateSubscription.remove();

      if (refreshRef.current?.userId === userId) {
        refreshRef.current = null;
      }
    };
  }, [userId]);


  const refresh = useCallback(() => {
    if (
      refreshRef.current &&
      refreshRef.current.userId === userId
    ) {
      refreshRef.current.run();
    }
  }, [userId]);


  // Preprečimo prikaz obvestil prejšnjega uporabnika.
  const currentSnapshot =
    snapshot?.userId === userId
      ? snapshot
      : null;

  const unreadCount =
    currentSnapshot?.unreadCount ?? 0;

  const revision =
    currentSnapshot?.revision ?? 0;


  const value = useMemo(
    () => ({
      userId,
      unreadCount,
      revision,
      refresh,
    }),
    [userId, unreadCount, revision, refresh]
  );


  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}


export function useNotifications() {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error(
      'useNotifications must be used within NotificationProvider'
    );
  }

  return context;
}