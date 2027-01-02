import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import {
  type ProviderBusiness,
  providerRepository,
} from "@/data/repositories/providerRepository";
import { selectedBusinessStorage } from "@/data/storage/selectedBusinessStorage";

import { supabase } from "@/data/supabase/client";
import { EmptyState } from "@/shared/components/EmptyState";
import { LoadingState } from "@/shared/components/LoadingState";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

import { BusinessPicker } from "../../components/BusinessPicker";

import ProviderHomeScreen from "../ProviderHome/ProviderHomeScreen";
import PickupScreen from "../Pickup/PickupScreen";
import PickupsOverviewScreen from "../PickupsOverview/PickupsOverviewScreen";
import RegisterBusinessScreen from "../RegisterBusiness/RegisterBusinessScreen";
import TeamManagementScreen from "../TeamManagement/TeamManagementScreen";
import PublishOfferScreen from "../PublishOffer/PublishOfferScreen";

import type { ProviderActionKey } from "../../providerActions";

type ScreenState =
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "error" }
  | {
      status: "ready";
      businesses: ProviderBusiness[];
      firstName: string | null;
      userId: string;
    };

type Props = {
  // Podjetje, izbrano v profilu pod »Moja podjetja«.
  initialBusinessId?: string | null;
  // Po ustvarjanju podjetja najprej pokažemo izbiro podjetja.
  openPicker?: boolean;
};

// Katero podjetje odpremo ob vstopu: izbrano v profilu, nato zadnje
// shranjeno, pri enem samem podjetju pa kar tega.
function chooseBusiness(
  businesses: ProviderBusiness[],
  preferredId: string | null,
  storedId: string | null,
  showPicker: boolean,
): string | null {
  const exists = (id: string | null) =>
    id !== null && businesses.some(business => business.id === id);

  if (exists(preferredId)) return preferredId;
  if (showPicker) return null;
  if (exists(storedId)) return storedId;
  if (businesses.length === 1) return businesses[0].id;

  return null;
}

// Vstop v ponudnikov način: izbira podjetja -> dinamičen začetni zaslon.
// Prijava je skupna za vso aplikacijo (zavihek Profil). Izbrano podjetje
// si zapomnimo, zato uporabnika ne sprašujemo ob vsakem vstopu.
export default function ProviderStartScreen({
  initialBusinessId = null,
  openPicker = false,
}: Props) {
  const router = useRouter();

  const [state, setState] = useState<ScreenState>({
    status: "loading",
  });

  const [selectedBusinessId, setSelectedBusinessId] =
    useState<string | null>(null);

  const [activeAction, setActiveAction] =
    useState<ProviderActionKey | null>(null);

  const [registering, setRegistering] = useState(false);

  // Izbira iz profila oziroma zahteva za izbiro velja samo ob prvem
  // nalaganju, pozneje obdržimo trenutno izbiro.
  const preference = useRef({
    businessId: initialBusinessId,
    showPicker: openPicker,
  });
  const selectedRef = useRef<string | null>(null);

  const selectBusiness = useCallback(
    (userId: string, businessId: string | null) => {
      selectedRef.current = businessId;
      setSelectedBusinessId(businessId);

      if (businessId) {
        selectedBusinessStorage.set(userId, businessId);
      }
    },
    [],
  );

  const load = useCallback(async (showSpinner: boolean) => {
    if (showSpinner) {
      setState({ status: "loading" });
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setState({ status: "signedOut" });
        return;
      }

      const userId = session.user.id;
      const [businesses, firstName, storedId] = await Promise.all([
        providerRepository.getMyBusinesses(),
        providerRepository.getFirstName(userId),
        selectedBusinessStorage.get(userId),
      ]);

      const { businessId, showPicker } = preference.current;
      preference.current = { businessId: null, showPicker: false };

      const next = chooseBusiness(
        businesses,
        businessId ?? selectedRef.current,
        storedId,
        showPicker,
      );

      selectBusiness(userId, next);
      setState({
        status: "ready",
        businesses,
        firstName,
        userId,
      });
    } catch {
      setState({ status: "error" });
    }
  }, [selectBusiness]);

  useEffect(() => {
    load(true);

    // Supabase odsvetuje klice API-ja neposredno v tem povratnem klicu,
    // zato ponovno nalaganje zamaknemo.
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        selectedRef.current = null;
        setSelectedBusinessId(null);
        setActiveAction(null);
        setRegistering(false);
        setTimeout(() => load(true), 0);
      }

      if (event === "SIGNED_IN") {
        setTimeout(() => load(false), 0);
      }
    });

    return () => data.subscription.unsubscribe();
  }, [load]);

  function openBuyer() {
    router.navigate("/");
  }

  function openProfile() {
    router.navigate("/profile");
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  function renderContent() {
    if (state.status === "loading") {
      return (
        <LoadingState
          message="Nalaganje ponudnikovega načina..."
        />
      );
    }

    if (state.status === "signedOut") {
      return (
        <EmptyState
          title="Prijava je potrebna"
          description="Prijavi se v profilu. Tam so pod Moja podjetja tudi tvoja podjetja."
          actionLabel="Prijavi se"
          onAction={openProfile}
        />
      );
    }

    if (state.status === "error") {
      return (
        <EmptyState
          title="Napaka pri nalaganju"
          description="Podatkov o podjetjih ni bilo mogoče naložiti. Preveri povezavo in poskusi znova."
          actionLabel="Poskusi znova"
          onAction={() => load(true)}
        />
      );
    }

    const {
      businesses,
      firstName,
      userId,
    } = state;

    if (registering) {
      return (
        <View style={styles.register}>
          <Pressable
            onPress={() => setRegistering(false)}
            accessibilityRole="button"
            style={styles.back}
          >
            <Text style={styles.backText}>‹ Nazaj</Text>
          </Pressable>
          <Text style={styles.title} accessibilityRole="header">
            Ustvari podjetje
          </Text>
          <RegisterBusinessScreen
            onRegistered={() => {
              // Novo podjetje izbere uporabnik na seznamu podjetij.
              setRegistering(false);
              selectedRef.current = null;
              setSelectedBusinessId(null);
              preference.current = { businessId: null, showPicker: true };
              load(false);
            }}
          />
        </View>
      );
    }

    if (businesses.length === 0) {
      return (
        <EmptyState
          title="Še nimaš podjetja"
          description="Ustvari podjetje in objavljaj ponudbe v BigDeal. Lahko te v ekipo povabi tudi obstoječe podjetje."
          actionLabel="Ustvari podjetje"
          onAction={() => setRegistering(true)}
        />
      );
    }

    const selectedBusiness =
      businesses.find(
        business => business.id === selectedBusinessId
      ) ?? null;

    if (!selectedBusiness) {
      return (
        <BusinessPicker
          businesses={businesses}
          onSelect={businessId => selectBusiness(userId, businessId)}
          onOpenBuyer={openBuyer}
          onCreateBusiness={() => setRegistering(true)}
        />
      );
    }

    // Namenski zaslon za preverjanje in potrditev prevzema.
    if (
      activeAction === "scanQr" &&
      selectedBusiness.permissions.canConfirmPickups
    ) {
      return (
        <PickupScreen
          key={selectedBusiness.id}
          businessId={selectedBusiness.id}
          businessName={selectedBusiness.name}
          onBack={() => setActiveAction(null)}
        />
      );
    }

    // Izbira vrste ponudbe pred prikazom obrazca.
    if (
      activeAction === "publishOffer" &&
      selectedBusiness.permissions.canManageOffers
    ) {
      return (
        <PublishOfferScreen
          key={selectedBusiness.id}
          businessName={selectedBusiness.name}
          businessId={selectedBusiness.id}
          onBack={() => setActiveAction(null)}
        />
      );
    }
    // Pregled današnjih in prihodnjih prevzemov.
    if (
      activeAction === "todayPickups" &&
      (selectedBusiness.permissions.canConfirmPickups ||
        selectedBusiness.permissions.canManageReservations)
    ) {
      return (
        <PickupsOverviewScreen
          key={selectedBusiness.id}
          businessId={selectedBusiness.id}
          businessName={selectedBusiness.name}
          onBack={() => setActiveAction(null)}
          onScan={
            selectedBusiness.permissions.canConfirmPickups
              ? () => setActiveAction("scanQr")
              : undefined
          }
        />
      );
    }

    // Namenski zaslon za upravljanje članov in povabil.
    if (
      activeAction === "team" &&
      selectedBusiness.permissions.canManageTeam
    ) {
      return (
        <TeamManagementScreen
          key={`${selectedBusiness.id}:${userId}`}
          business={selectedBusiness}
          currentUserId={userId}
          onBack={() => setActiveAction(null)}
        />
      );
    }

    return (
      <ProviderHomeScreen
        business={selectedBusiness}
        firstName={firstName}
        // Tudi pri enem podjetju: na izbiri je gumb za novo podjetje.
        canSwitchBusiness
        onSwitchBusiness={() => {
          setActiveAction(null);
          selectedRef.current = null;
          setSelectedBusinessId(null);
        }}
        onOpenBuyer={openBuyer}
        onSignOut={signOut}
        onAction={action => {
          if (
            action === "scanQr" &&
            selectedBusiness.permissions.canConfirmPickups
          ) {
            setActiveAction(action);
            return true;
          }

          if (
            action === "todayPickups" &&
            (selectedBusiness.permissions.canConfirmPickups ||
              selectedBusiness.permissions.canManageReservations)
          ) {
            setActiveAction(action);
            return true;
          }

          if (
            action === "team" &&
            selectedBusiness.permissions.canManageTeam
          ) {
            setActiveAction(action);
            return true;
          }

          if (
            action === "publishOffer" &&
            selectedBusiness.permissions.canManageOffers
          ) {
            setActiveAction(action);
            return true;
          }

          return false;
        }}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.inner}>
          {renderContent()}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    flexGrow: 1,
    padding: spacing.lg,
    // Na spletu je zgoraj plavajoča vrstica z zavihki.
    paddingTop: Platform.OS === "web" ? 88 : spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  inner: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
  },

  register: { gap: spacing.md },
  back: { alignSelf: "flex-start", paddingVertical: spacing.xs },
  backText: { ...typography.bodySmall, color: colors.primary, fontWeight: "600" },
  title: { ...typography.screenTitle, color: colors.text },
});
