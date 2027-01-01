import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  groupPickups,
  providerReservationsRepository,
  type PickupOverview,
  type ProviderReservation,
} from '@/data/repositories/providerReservationsRepository';
import {
  formatPickupInterval,
  formatPickupTime,
  formatPrice,
  formatQuantity,
} from '@/features/reservations/reservationFormatters';
import { AppIcon } from '@/shared/components/AppIcon';
import { EmptyState } from '@/shared/components/EmptyState';
import { LoadingState } from '@/shared/components/LoadingState';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Props = {
  businessId: string;
  businessName: string;
  onBack: () => void;
  // Samo za člane s pravico do potrjevanja prevzemov.
  onScan?: () => void;
};

type TodayTab = 'waiting' | 'completed' | 'other';

const TODAY_TABS: { key: TodayTab; label: string }[] = [
  { key: 'waiting', label: 'Čaka' },
  { key: 'completed', label: 'Prevzeto' },
  { key: 'other', label: 'Ostalo' },
];

const EMPTY_TODAY: Record<TodayTab, string> = {
  waiting: 'Danes ni več prevzemov, ki čakajo.',
  completed: 'Danes še ni prevzetih rezervacij.',
  other: 'Danes ni preklicanih ali poteklih rezervacij.',
};

const STATUS_LABELS: Record<ProviderReservation['status'], string> = {
  CONFIRMED: 'Čaka na prevzem',
  COMPLETED: 'Prevzeto',
  CANCELLED: 'Kupec je preklical',
  CANCELLED_BY_PROVIDER: 'Preklicano',
  EXPIRED: 'Ni prevzeto',
};

function ReservationRow({ reservation }: { reservation: ProviderReservation }) {
  const completed = reservation.status === 'COMPLETED';
  const inactive = reservation.status !== 'CONFIRMED' && !completed;

  return (
    <View
      style={[styles.row, inactive && styles.inactive]}
      accessible
      accessibilityLabel={`${reservation.customerName}, ${reservation.offerTitle}, ${formatQuantity(
        reservation.quantity
      )}, ${formatPickupInterval(reservation.pickupStartsAt, reservation.pickupEndsAt)}, ${
        STATUS_LABELS[reservation.status]
      }`}
    >
      <View style={styles.time}>
        <Text style={styles.timeText}>{formatPickupTime(reservation.pickupStartsAt)}</Text>
        <Text style={styles.timeEnd}>{formatPickupTime(reservation.pickupEndsAt)}</Text>
      </View>
      <View style={styles.rowText}>
        <Text style={styles.customer}>{reservation.customerName}</Text>
        <Text style={styles.offer} numberOfLines={2}>
          {reservation.offerTitle} · {formatQuantity(reservation.quantity)}
        </Text>
        {completed && reservation.completedAt ? (
          <Text style={styles.meta}>Prevzeto ob {formatPickupTime(reservation.completedAt)}</Text>
        ) : null}
        {inactive ? (
          <Text style={styles.meta}>
            {STATUS_LABELS[reservation.status]}
            {reservation.cancellationReason ? `: ${reservation.cancellationReason}` : ''}
          </Text>
        ) : null}
      </View>
      <View style={styles.right}>
        <Text style={styles.price}>{formatPrice(reservation.totalPrice)}</Text>
        {completed ? <AppIcon name="circle-check" size={18} color={colors.success} /> : null}
      </View>
    </View>
  );
}

// Prevzemi: zgoraj današnji (čakajo, prevzeti, ostali), spodaj prihodnji
// po dnevih. Akcijske ponudbe nimajo rezervacij, zato jih tu ni.
export default function PickupsOverviewScreen({ businessId, businessName, onBack, onScan }: Props) {
  const [overview, setOverview] = useState<PickupOverview | null>(null);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<TodayTab>('waiting');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const now = new Date();

    providerReservationsRepository
      .getPickups(businessId, now)
      .then((reservations) => {
        if (!active) return;

        setOverview(groupPickups(reservations, now));
        setError(false);
      })
      .catch(() => {
        if (active) setError(true);
      });

    return () => {
      active = false;
    };
  }, [businessId, reloadKey]);

  const reload = useCallback(() => {
    setError(false);
    setReloadKey((key) => key + 1);
  }, []);

  let content;

  if (error && !overview) {
    content = (
      <EmptyState
        title="Prevzemov ni bilo mogoče naložiti"
        description="Preveri povezavo in poskusi znova."
        actionLabel="Poskusi znova"
        onAction={reload}
      />
    );
  } else if (!overview) {
    content = <LoadingState message="Nalaganje prevzemov ..." />;
  } else {
    const todayList = overview.today[tab];
    const upcomingCount = overview.upcoming.reduce((sum, day) => sum + day.reservations.length, 0);

    content = (
      <>
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Danes
            </Text>
            <Text style={styles.sectionCount}>
              {overview.today.waiting.length} čaka · {overview.today.completed.length} prevzeto
            </Text>
          </View>

          <View style={styles.tabs} accessibilityRole="tablist">
            {TODAY_TABS.map((item) => {
              const selected = item.key === tab;
              const count = overview.today[item.key].length;

              return (
                <Pressable
                  key={item.key}
                  onPress={() => setTab(item.key)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${item.label} (${count})`}
                  style={[styles.tab, selected && styles.tabSelected]}
                >
                  <Text style={[styles.tabText, selected && styles.tabTextSelected]}>
                    {item.label} ({count})
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {todayList.length === 0 ? (
            <Text style={styles.empty}>{EMPTY_TODAY[tab]}</Text>
          ) : (
            <View style={styles.list}>
              {todayList.map((reservation) => (
                <ReservationRow key={reservation.id} reservation={reservation} />
              ))}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Prihodnji prevzemi
            </Text>
            <Text style={styles.sectionCount}>{upcomingCount}</Text>
          </View>

          {overview.upcoming.length === 0 ? (
            <Text style={styles.empty}>Za naslednje dni še ni rezervacij.</Text>
          ) : (
            overview.upcoming.map((day) => (
              <View key={day.key} style={styles.list}>
                <Text style={styles.dayLabel}>{day.label}</Text>
                {day.reservations.map((reservation) => (
                  <ReservationRow key={reservation.id} reservation={reservation} />
                ))}
              </View>
            ))
          )}

          {overview.upcomingCancelled > 0 ? (
            <Text style={styles.meta}>
              Preklicane prihodnje rezervacije: {overview.upcomingCancelled}
            </Text>
          ) : null}
        </View>

        <Text style={styles.note}>
          Tu so samo rezervacije rezervacijskih ponudb. Akcijske ponudbe kupci izkoristijo
          neposredno v trgovini, brez rezervacije in prevzema.
        </Text>
      </>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={onBack} accessibilityRole="button" style={styles.back}>
          <Text style={styles.backText}>‹ Nazaj</Text>
        </Pressable>
        <Pressable
          onPress={reload}
          accessibilityRole="button"
          accessibilityLabel="Osveži prevzeme"
          style={styles.back}
        >
          <AppIcon name="refresh-cw" size={18} color={colors.primary} />
        </Pressable>
      </View>

      <View>
        <Text style={styles.title} accessibilityRole="header">
          Prevzemi
        </Text>
        <Text style={styles.business}>{businessName}</Text>
      </View>

      {onScan ? (
        <PrimaryButton title="Skeniraj QR-kodo" onPress={onScan} fullWidth />
      ) : null}

      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  back: { paddingVertical: spacing.xs, paddingHorizontal: spacing.xs },
  backText: { ...typography.bodySmall, color: colors.primary, fontWeight: '600' },
  title: { ...typography.screenTitle, color: colors.text },
  business: { ...typography.bodySmall, color: colors.textSecondary },
  section: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  sectionTitle: { ...typography.cardTitle, fontSize: 18, color: colors.text },
  sectionCount: { ...typography.caption, color: colors.textSecondary },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.full,
    padding: spacing.xs,
  },
  tab: {
    flex: 1,
    minHeight: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabSelected: { backgroundColor: colors.surface },
  tabText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  tabTextSelected: { color: colors.primary },
  list: { gap: spacing.sm },
  dayLabel: { ...typography.bodySmall, color: colors.text, fontWeight: '700', marginTop: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  inactive: { opacity: 0.6 },
  time: { alignItems: 'center', minWidth: 48 },
  timeText: { ...typography.bodySmall, color: colors.text, fontWeight: '700' },
  timeEnd: { ...typography.caption, color: colors.textSecondary },
  rowText: { flex: 1, gap: 2 },
  customer: { ...typography.body, color: colors.text, fontWeight: '600' },
  offer: { ...typography.caption, color: colors.textSecondary },
  meta: { ...typography.caption, color: colors.textSecondary },
  right: { alignItems: 'flex-end', gap: spacing.xs },
  price: { ...typography.bodySmall, color: colors.text, fontWeight: '600' },
  empty: { ...typography.bodySmall, color: colors.textSecondary },
  note: { ...typography.caption, color: colors.textSecondary },
});
