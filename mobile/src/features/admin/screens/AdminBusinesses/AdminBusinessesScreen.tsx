import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  adminRepository,
  getAdminErrorMessage,
  type AdminBusiness,
  type AdminBusinessStatus,
} from '@/data/repositories/adminRepository';
import { AppInput } from '@/shared/components/AppInput';
import { EmptyState } from '@/shared/components/EmptyState';
import { FormMessage } from '@/shared/components/FormMessage';
import { LoadingState } from '@/shared/components/LoadingState';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { SecondaryButton } from '@/shared/components/SecondaryButton';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const TABS: { key: AdminBusinessStatus; label: string }[] = [
  { key: 'PENDING', label: 'Čaka' },
  { key: 'VERIFIED', label: 'Potrjena' },
  { key: 'REJECTED', label: 'Zavrnjena' },
];

const EMPTY: Record<AdminBusinessStatus, string> = {
  PENDING: 'Ni podjetij, ki čakajo na potrditev.',
  VERIFIED: 'Ni potrjenih podjetij.',
  REJECTED: 'Ni zavrnjenih podjetij.',
};

function formatDate(value: string): string {
  const date = new Date(value);

  return `${date.getDate()}. ${date.getMonth() + 1}. ${date.getFullYear()}`;
}

function Detail({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;

  return (
    <View style={styles.detail}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} selectable>
        {value}
      </Text>
    </View>
  );
}

type CardProps = {
  business: AdminBusiness;
  busy: boolean;
  onVerify: () => void;
  onReject: (reason: string) => Promise<boolean>;
};

function BusinessCard({ business, busy, onVerify, onReject }: CardProps) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string>();

  async function submitRejection() {
    if (!reason.trim()) {
      setReasonError('Vnesi razlog. Lastnik ga bo videl in lahko podatke popravi.');
      return;
    }

    setReasonError(undefined);

    if (await onReject(reason)) {
      setRejecting(false);
      setReason('');
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.name}>{business.name}</Text>
        <Text style={styles.date}>Prijava: {formatDate(business.createdAt)}</Text>
      </View>

      <Detail label="Uradni naziv" value={business.legalName} />
      <Detail label="Matična številka" value={business.registrationNumber} />
      <Detail label="Davčna številka" value={business.taxNumber} />
      <Detail
        label="Poslovalnica"
        value={[business.locationName, business.address].filter(Boolean).join(', ') || null}
      />
      <Detail label="E-pošta podjetja" value={business.email} />
      <Detail label="Telefon" value={business.phone} />
      <Detail label="Spletna stran" value={business.websiteUrl} />
      <Detail
        label="Lastnik"
        value={[business.ownerName, business.ownerEmail].filter(Boolean).join(', ') || null}
      />
      {business.status === 'REJECTED' ? (
        <Detail label="Razlog zavrnitve" value={business.rejectionReason} />
      ) : null}
      {!business.isActive ? <FormMessage type="info" message="Podjetje je deaktivirano." /> : null}

      {business.status !== 'VERIFIED' && !rejecting ? (
        <View style={styles.actions}>
          <View style={styles.action}>
            <PrimaryButton
              title="Potrdi"
              onPress={onVerify}
              loading={busy}
              fullWidth
            />
          </View>
          {business.status === 'PENDING' ? (
            <View style={styles.action}>
              <SecondaryButton
                title="Zavrni"
                onPress={() => setRejecting(true)}
                disabled={busy}
                fullWidth
              />
            </View>
          ) : null}
        </View>
      ) : null}

      {rejecting ? (
        <View style={styles.reject}>
          <AppInput
            label="Razlog zavrnitve"
            value={reason}
            onChangeText={setReason}
            placeholder="npr. Matična številka se ne ujema z imenom podjetja."
            multiline
            error={reasonError}
          />
          <View style={styles.actions}>
            <View style={styles.action}>
              <PrimaryButton
                title="Zavrni podjetje"
                onPress={submitRejection}
                loading={busy}
                fullWidth
              />
            </View>
            <View style={styles.action}>
              <SecondaryButton
                title="Prekliči"
                onPress={() => {
                  setRejecting(false);
                  setReasonError(undefined);
                }}
                disabled={busy}
                fullWidth
              />
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

// Administracija: podjetja po stanju preverjanja. Admin pregleda uradne
// podatke in lastnika ter podjetje potrdi ali zavrne z razlogom.
// Lastnik dobi obvestilo v aplikaciji (to naredi baza).
export default function AdminBusinessesScreen() {
  const [tab, setTab] = useState<AdminBusinessStatus>('PENDING');
  const [businesses, setBusinesses] = useState<AdminBusiness[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    let active = true;

    adminRepository
      .getBusinesses(tab)
      .then((items) => {
        if (!active) return;

        setBusinesses(items);
        setLoadError('');
      })
      .catch((error) => {
        if (active) setLoadError(getAdminErrorMessage(error));
      });

    return () => {
      active = false;
    };
  }, [tab, reloadKey]);

  function changeTab(next: AdminBusinessStatus) {
    if (next === tab) return;

    setBusinesses(null);
    setMessage(null);
    setTab(next);
  }

  async function run(business: AdminBusiness, action: () => Promise<void>, success: string) {
    if (busyRef.current) return false;

    busyRef.current = true;
    setBusyId(business.id);
    setMessage(null);

    try {
      await action();
      setBusinesses((current) => current?.filter((item) => item.id !== business.id) ?? current);
      setMessage({ type: 'success', text: success });
      return true;
    } catch (error) {
      setMessage({ type: 'error', text: getAdminErrorMessage(error) });
      return false;
    } finally {
      busyRef.current = false;
      setBusyId(null);
    }
  }

  let content;

  if (loadError && !businesses) {
    content = (
      <EmptyState
        title="Podjetij ni bilo mogoče naložiti"
        description={loadError}
        actionLabel="Poskusi znova"
        onAction={() => {
          setLoadError('');
          setReloadKey((key) => key + 1);
        }}
      />
    );
  } else if (!businesses) {
    content = <LoadingState message="Nalaganje podjetij ..." />;
  } else if (businesses.length === 0) {
    content = <Text style={styles.empty}>{EMPTY[tab]}</Text>;
  } else {
    content = businesses.map((business) => (
      <BusinessCard
        key={business.id}
        business={business}
        busy={busyId === business.id}
        onVerify={() =>
          run(
            business,
            () => adminRepository.verifyBusiness(business.id),
            `${business.name} je potrjeno. Lastnik je dobil obvestilo.`
          )
        }
        onReject={(reason) =>
          run(
            business,
            () => adminRepository.rejectBusiness(business.id, reason),
            `${business.name} je zavrnjeno. Lastnik je dobil obvestilo z razlogom.`
          )
        }
      />
    ));
  }

  return (
    <View style={styles.container}>
      <Text style={styles.intro}>
        Preveri uradne podatke podjetja (npr. v Poslovnem registru AJPES) in ga potrdi. Šele
        potrjeno podjetje lahko objavlja ponudbe.
      </Text>

      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((item) => {
          const selected = item.key === tab;

          return (
            <Pressable
              key={item.key}
              onPress={() => changeTab(item.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              style={[styles.tab, selected && styles.tabSelected]}
            >
              <Text style={[styles.tabText, selected && styles.tabTextSelected]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {message ? <FormMessage type={message.type} message={message.text} /> : null}

      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  intro: { ...typography.bodySmall, color: colors.textSecondary },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.full,
    padding: spacing.xs,
  },
  tab: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabSelected: { backgroundColor: colors.surface },
  tabText: { ...typography.bodySmall, color: colors.textSecondary, fontWeight: '600' },
  tabTextSelected: { color: colors.primary },
  empty: { ...typography.bodySmall, color: colors.textSecondary, textAlign: 'center' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardHeader: { gap: 2, marginBottom: spacing.xs },
  name: { ...typography.cardTitle, fontSize: 18, color: colors.text },
  date: { ...typography.caption, color: colors.textSecondary },
  detail: { flexDirection: 'row', gap: spacing.sm },
  detailLabel: { ...typography.caption, color: colors.textSecondary, width: 120 },
  detailValue: { ...typography.bodySmall, color: colors.text, flex: 1 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  action: { flex: 1 },
  reject: { gap: spacing.sm, marginTop: spacing.sm },
});
