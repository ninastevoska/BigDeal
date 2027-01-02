import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  notificationRepository,
  type AppNotification,
  type NotificationPage,
} from '@/data/repositories/notificationRepository';

import {
  useNotifications,
} from '../NotificationProvider';

import {
  AppIcon,
  type AppIconName,
} from '@/shared/components/AppIcon';

import { EmptyState } from '@/shared/components/EmptyState';
import { FormMessage } from '@/shared/components/FormMessage';
import { IconButton } from '@/shared/components/IconButton';
import { LoadingState } from '@/shared/components/LoadingState';
import { SecondaryButton } from '@/shared/components/SecondaryButton';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';


type Props = {
  userId: string;
  onBack: () => void;
  onOpenNotification?: (
    notification: AppNotification
  ) => boolean;
};

type ScreenState =
  | { status: 'loading' }
  | { status: 'error' }
  | {
      status: 'ready';
      page: NotificationPage;
    };


function getNotificationIcon(
  notification: AppNotification
): AppIconName {
  const { type } = notification;

  if (
    type.startsWith('INVITATION_') ||
    type === 'PERMISSIONS_CHANGED'
  ) {
    return 'users';
  }

  if (type.includes('RESERVATION')) {
    return 'ticket';
  }

  if (
    type === 'LOW_STOCK' ||
    type === 'SOLD_OUT' ||
    type === 'STOCK_AVAILABLE'
  ) {
    return 'package';
  }

  if (type.startsWith('BUSINESS_')) {
    return 'store';
  }

  if (type.includes('OFFER')) {
    return 'tag';
  }

  return 'bell';
}

function formatDate(value: string): string {
  return new Date(value).toLocaleString('sl-SI', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}


export default function NotificationsScreen({
  userId,
  onBack,
  onOpenNotification,
}: Props) {
  const {
    unreadCount,
    revision,
    refresh,
  } = useNotifications();

  const [state, setState] = useState<ScreenState>({
    status: 'loading',
  });

  const [reloadKey, setReloadKey] = useState(0);

  const [loadingMore, setLoadingMore] =
    useState(false);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');

  const [selected, setSelected] =
    useState<AppNotification | null>(null);

  const generation = useRef(0);
  const pageLocked = useRef(false);
  const operationLocked = useRef(false);
  const mounted = useRef(true);


  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);


  // Prvo nalaganje in osveževanje ob Realtime dogodkih.
  useEffect(() => {
    const version = ++generation.current;

    let active = true;

    notificationRepository
      .getNotifications(userId)
      .then(page => {
        if (!active) return;

        setState({
          status: 'ready',
          page,
        });
      })
      .catch(() => {
        if (active) {
          setState({ status: 'error' });
        }
      })
      .finally(() => {
        if (active) {
          pageLocked.current = false;
          setLoadingMore(false);
        }
      });

   return () => {
  active = false;
  generation.current = version + 1;
};
  }, [userId, revision, reloadKey]);


  function reload() {
    setError('');
    setReloadKey(value => value + 1);
    refresh();
  }


  // Postopno nalaganje starejših obvestil.
  async function loadMore() {
    if (
      state.status !== 'ready' ||
      !state.page.nextCursor ||
      pageLocked.current
    ) {
      return;
    }

    pageLocked.current = true;

    setLoadingMore(true);
    setError('');

    const version = generation.current;

    try {
      const nextPage =
        await notificationRepository.getNotifications(
          userId,
          state.page.nextCursor
        );

      if (
        !mounted.current ||
        version !== generation.current
      ) {
        return;
      }

      setState(previous => {
        if (previous.status !== 'ready') {
          return previous;
        }

        const existingIds = new Set(
          previous.page.items.map(item => item.id)
        );

        return {
          status: 'ready',
          page: {
            items: [
              ...previous.page.items,
              ...nextPage.items.filter(
                item => !existingIds.has(item.id)
              ),
            ],
            nextCursor: nextPage.nextCursor,
          },
        };
      });

    } catch {
      if (
        mounted.current &&
        version === generation.current
      ) {
        setError(
          'Starejših obvestil ni bilo mogoče naložiti.'
        );
      }

    } finally {
      if (
        mounted.current &&
        version === generation.current
      ) {
        pageLocked.current = false;
        setLoadingMore(false);
      }
    }
  }


  async function markRead(
    notification: AppNotification,
    openContent: boolean
  ) {
    if (operationLocked.current) return;

    operationLocked.current = true;

    setSaving(true);
    setError('');

    try {
      if (!notification.readAt) {
        await notificationRepository.markAsRead(
          notification.id
        );

        if (!mounted.current) return;

        const readAt = new Date().toISOString();

        setState(previous => {
          if (previous.status !== 'ready') {
            return previous;
          }

          return {
            ...previous,
            page: {
              ...previous.page,
              items: previous.page.items.map(item =>
                item.id === notification.id
                  ? { ...item, readAt }
                  : item
              ),
            },
          };
        });

        refresh();
      }

      if (openContent && mounted.current) {
        const opened =
          onOpenNotification?.(notification) ?? false;

        if (!opened) {
          setSelected(notification);
        }
      }

    } catch {
      if (mounted.current) {
        setError(
          'Obvestila ni bilo mogoče označiti kot prebranega.'
        );
      }

    } finally {
      operationLocked.current = false;

      if (mounted.current) {
        setSaving(false);
      }
    }
  }


  async function markAllAsRead() {
    if (operationLocked.current) return;

    operationLocked.current = true;

    setSaving(true);
    setError('');

    try {
      await notificationRepository.markAllAsRead();

      if (!mounted.current) return;

      const readAt = new Date().toISOString();

      setState(previous => {
        if (previous.status !== 'ready') {
          return previous;
        }

        return {
          ...previous,
          page: {
            ...previous.page,
            items: previous.page.items.map(item => ({
              ...item,
              readAt: item.readAt ?? readAt,
            })),
          },
        };
      });

      refresh();

    } catch {
      if (mounted.current) {
        setError(
          'Obvestil ni bilo mogoče označiti kot prebranih.'
        );
      }

    } finally {
      operationLocked.current = false;

      if (mounted.current) {
        setSaving(false);
      }
    }
  }


  function renderNotification(
    notification: AppNotification
  ) {
    const unread = !notification.readAt;

    return (
      <View
        key={notification.id}
        style={[
          styles.card,
          unread && styles.unreadCard,
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            `${unread ? 'Neprebrano: ' : ''}${notification.title}`
          }
          onPress={() => markRead(notification, true)}
          disabled={saving}
          style={({ pressed }) => [
            styles.cardMain,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.icon}>
            <AppIcon
              name={getNotificationIcon(notification)}
              size={23}
              color={colors.primary}
            />
          </View>

          <View style={styles.info}>
            <Text style={[
              styles.cardTitle,
              unread && styles.unreadTitle,
            ]}>
              {notification.title}
            </Text>

            <Text style={styles.body}>
              {notification.body}
            </Text>

            <Text style={styles.date}>
              {formatDate(notification.createdAt)}
            </Text>
          </View>
        </Pressable>

        <View style={styles.cardEnd}>
          {unread ? (
            <>
              <View style={styles.unreadDot} />

              <IconButton
                icon="check"
                accessibilityLabel={
                  `Označi kot prebrano: ${notification.title}`
                }
                onPress={() => markRead(notification, false)}
                variant="ghost"
                disabled={saving}
              />
            </>
          ) : (
            <AppIcon
              name="chevron-right"
              size={17}
              color={colors.textSecondary}
            />
          )}
        </View>
      </View>
    );
  }


  function renderContent() {
    if (selected) {
      return (
        <View style={styles.detailCard}>
          <View style={styles.icon}>
            <AppIcon
              name={getNotificationIcon(selected)}
              color={colors.primary}
              size={23}
            />
          </View>

          <Text style={styles.title}>
            {selected.title}
          </Text>

          <Text style={styles.body}>
            {selected.body}
          </Text>

          <Text style={styles.date}>
            {formatDate(selected.createdAt)}
          </Text>
        </View>
      );
    }

    if (state.status === 'loading') {
      return (
        <LoadingState message="Nalaganje obvestil ..." />
      );
    }

    if (state.status === 'error') {
      return (
        <EmptyState
          title="Obvestila niso na voljo"
          description="Preveri povezavo in poskusi znova."
          actionLabel="Poskusi znova"
          onAction={reload}
        />
      );
    }

    if (state.page.items.length === 0) {
      return (
        <EmptyState
          title="Nimaš obvestil"
          description="Tukaj bodo prikazana tvoja obvestila."
        />
      );
    }

    const hasUnread =
      unreadCount > 0 ||
      state.page.items.some(item => !item.readAt);

    return (
      <>
        {hasUnread && (
          <Pressable
            accessibilityRole="button"
            onPress={markAllAsRead}
            disabled={saving}
            style={styles.markAll}
          >
            <AppIcon
              name="check"
              size={17}
              color={colors.primary}
            />

            <Text style={styles.markAllText}>
              Označi vsa kot prebrana
            </Text>
          </Pressable>
        )}

        {error ? (
          <FormMessage
            type="error"
            message={error}
          />
        ) : null}

        {state.page.items.map(renderNotification)}

        {state.page.nextCursor && (
          <SecondaryButton
            title={
              loadingMore
                ? 'Nalaganje ...'
                : 'Prikaži starejša obvestila'
            }
            onPress={loadMore}
            disabled={loadingMore}
            fullWidth
          />
        )}
      </>
    );
  }


  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <IconButton
          icon="arrow-left"
          accessibilityLabel="Nazaj"
          onPress={() => {
            if (selected) {
              setSelected(null);
            } else {
              onBack();
            }
          }}
          disabled={saving}
        />

        <Text style={styles.title}>
          {selected ? 'Podrobnosti obvestila' : 'Obvestila'}
        </Text>

        {!selected && (
          <IconButton
            icon="refresh-cw"
            accessibilityLabel="Osveži obvestila"
            onPress={reload}
            variant="ghost"
            disabled={saving}
          />
        )}
      </View>

      {renderContent()}
    </ScrollView>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.md,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  title: {
    ...typography.sectionTitle,
    color: colors.text,
    flexShrink: 1,
    flex: 1,
  },

  markAll: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },

  markAllText: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
  },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.xs,
  },

  unreadCard: {
    backgroundColor: colors.accentSoft,
  },

  cardMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },

  pressed: {
    opacity: 0.7,
  },

  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  info: {
    flex: 1,
    gap: spacing.xs,
  },

  cardTitle: {
    ...typography.cardTitle,
    color: colors.text,
  },

  unreadTitle: {
    fontWeight: '700',
  },

  body: {
    ...typography.bodySmall,
    color: colors.text,
  },

  date: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  cardEnd: {
    alignItems: 'center',
    gap: spacing.xs,
  },

  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },

  detailCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
});