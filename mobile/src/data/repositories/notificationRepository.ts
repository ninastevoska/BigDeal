import { supabase } from '@/data/supabase/client';
import type { Database } from '@/data/supabase/database.types';

export type NotificationType =
  Database['public']['Enums']['notification_type'];

type NotificationRow =
  Database['public']['Tables']['notifications']['Row'];

export type AppNotification = {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  offerId: string | null;
  reservationId: string | null;
  businessId: string | null;
  metadata: NotificationRow['metadata'];
  readAt: string | null;
  createdAt: string;
};

type NotificationCursor = {
  id: string;
  createdAt: string;
};

export type NotificationPage = {
  items: AppNotification[];
  nextCursor: NotificationCursor | null;
};

const PAGE_SIZE = 25;

const notificationColumns =
  'id, type, title, body, offer_id, reservation_id, business_id, metadata, read_at, created_at';

type SelectedNotificationRow = Pick<
  NotificationRow,
  | 'id'
  | 'type'
  | 'title'
  | 'body'
  | 'offer_id'
  | 'reservation_id'
  | 'business_id'
  | 'metadata'
  | 'read_at'
  | 'created_at'
>;

function mapNotification(
  row: SelectedNotificationRow
): AppNotification {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    offerId: row.offer_id,
    reservationId: row.reservation_id,
    businessId: row.business_id,
    metadata: row.metadata,
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

let subscriptionSequence = 0;

export const notificationRepository = {
  // Pridobivanje obvestil od najnovejšega do najstarejšega.
  async getNotifications(
    userId: string,
    cursor: NotificationCursor | null = null
  ): Promise<NotificationPage> {
    let query = supabase
      .from('notifications')
      .select(notificationColumns)
      .eq('user_id', userId);

    if (cursor) {
      query = query.or(
        `created_at.lt.${cursor.createdAt},` +
        `and(created_at.eq.${cursor.createdAt},id.lt.${cursor.id})`
      );
    }

    const { data, error } = await query
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(PAGE_SIZE + 1);

    if (error) throw error;

    const rows = data ?? [];
    const hasMore = rows.length > PAGE_SIZE;

    const items = rows
      .slice(0, PAGE_SIZE)
      .map(mapNotification);

    const last = items[items.length - 1];

    return {
      items,
      nextCursor: hasMore && last
        ? {
            id: last.id,
            createdAt: last.createdAt,
          }
        : null,
    };
  },

  // Pridobimo samo število neprebranih obvestil.
  async getUnreadCount(userId: string): Promise<number> {
    const { count, error } = await supabase
      .from('notifications')
      .select('id', {
        count: 'exact',
        head: true,
      })
      .eq('user_id', userId)
      .is('read_at', null);

    if (error) throw error;

    return count ?? 0;
  },

  // Označitev posameznega obvestila.
  async markAsRead(notificationId: string): Promise<void> {
    const { error } = await supabase.rpc(
      'mark_notification_read',
      {
        p_notification_id: notificationId,
      }
    );

    if (error) throw error;
  },

  // Označitev vseh obvestil kot prebranih.
  async markAllAsRead(): Promise<void> {
    const { error } = await supabase.rpc(
      'mark_all_notifications_read'
    );

    if (error) throw error;
  },

  // Spremljanje novih obvestil in sprememb njihovega stanja.
  subscribe(
    userId: string,
    onChange: () => void
  ): () => void {
    let active = true;

    function notifyChange() {
      if (active) onChange();
    }

    const channel = supabase
      .channel(
        `notifications:${userId}:${++subscriptionSequence}`
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        notifyChange
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        notifyChange
      )
      .subscribe(status => {
        if (status === 'SUBSCRIBED') {
          notifyChange();
        }
      });

    // Ob odhodu uporabnika odstranimo naročnino.
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  },
};