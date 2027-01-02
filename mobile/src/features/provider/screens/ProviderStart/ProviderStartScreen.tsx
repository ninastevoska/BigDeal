import { useCallback, useEffect, useState } from "react";
import { Platform, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import {
  type ProviderBusiness,
  providerRepository,
} from "@/data/repositories/providerRepository";

import { supabase } from "@/data/supabase/client";
import { EmptyState } from "@/shared/components/EmptyState";
import { LoadingState } from "@/shared/components/LoadingState";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

import { BusinessPicker } from "../../components/BusinessPicker";
import { ProviderSignIn } from "../../components/ProviderSignIn";

import ProviderHomeScreen from "../ProviderHome/ProviderHomeScreen";
import PickupScreen from "../Pickup/PickupScreen";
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

// Vstop v ponudnikov način: prijava -> izbira podjetja -> dinamičen začetni zaslon.
export default function ProviderStartScreen() {
  const router = useRouter();

  const [state, setState] = useState<ScreenState>({
    status: "loading",
  });

  const [selectedBusinessId, setSelectedBusinessId] =
    useState<string | null>(null);

  const [activeAction, setActiveAction] =
    useState<ProviderActionKey | null>(null);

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

      const [businesses, firstName] = await Promise.all([
        providerRepository.getMyBusinesses(),
        providerRepository.getFirstName(session.user.id),
      ]);

      setState({
        status: "ready",
        businesses,
        firstName,
        userId: session.user.id,
      });

    } catch {
      setState({ status: "error" });
    }
  }, []);

  useEffect(() => {
    load(true);

    // Supabase odsvetuje klice API-ja neposredno v tem povratnem klicu,
    // zato ponovno nalaganje zamaknemo.
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setSelectedBusinessId(null);
        setActiveAction(null);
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
        <ProviderSignIn onOpenBuyer={openBuyer} />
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

    if (businesses.length === 0) {
      return (
        <EmptyState
          title="Še nimaš podjetja"
          description="Tvoj račun ni član nobenega podjetja. Registracija podjetja bo na voljo v profilu, do takrat pa lahko odkrivaš ugodnosti."
          actionLabel="Odkrij ugodnosti"
          onAction={openBuyer}
        />
      );
    }

    // Pri enem podjetju izbire ne prikažemo.
    const selectedBusiness =
      businesses.find(
        business => business.id === selectedBusinessId
      ) ??
      (businesses.length === 1 ? businesses[0] : null);

    if (!selectedBusiness) {
      return (
        <BusinessPicker
          businesses={businesses}
          onSelect={setSelectedBusinessId}
          onOpenBuyer={openBuyer}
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
        canSwitchBusiness={businesses.length > 1}
        onSwitchBusiness={() => {
          setActiveAction(null);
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
});