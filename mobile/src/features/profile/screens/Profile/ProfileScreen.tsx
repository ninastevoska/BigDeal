import { useCallback, useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";

import type { User } from "@supabase/supabase-js";

import {
  authRepository,
  hasPasswordLogin,
  isGoogleUser,
} from "@/data/repositories/authRepository";
import {
  profileRepository,
  type UserProfile,
} from "@/data/repositories/profileRepository";
import { adminRepository } from "@/data/repositories/adminRepository";
import AdminBusinessesScreen from "@/features/admin/screens/AdminBusinesses/AdminBusinessesScreen";
import { getAuthErrorMessage } from "@/features/auth/authErrors";
import { EmailChangeForm } from "@/features/profile/components/EmailChangeForm";
import { MyBusinessesSection } from "@/features/profile/components/MyBusinessesSection";
import { PasswordChangeForm } from "@/features/profile/components/PasswordChangeForm";
import { PersonalDetailsForm } from "@/features/profile/components/PersonalDetailsForm";
import { ProfileAvatarPicker } from "@/features/profile/components/ProfileAvatarPicker";
import { ProfileInvitationsShortcut } from "@/features/profile/components/ProfileInvitationsShortcut";
import {
  ProfileMenu,
  type ProfileMenuItem,
  ProfileSubpageHeader,
} from "@/features/profile/components/ProfileMenu";
import { ProfileNotificationsShortcut } from "@/features/profile/components/ProfileNotificationsShortcut";
import { ProfilePrivacySettings } from "@/features/profile/components/ProfilePrivacySettings";
import { ProfileSection } from "@/features/profile/components/ProfileSection";
import { SavedOffersSection } from "@/features/profile/components/SavedOffersSection";
import RegisterBusinessScreen from "@/features/provider/screens/RegisterBusiness/RegisterBusinessScreen";
import { profileImageService } from "@/services/profileImageService";
import { EmptyState } from "@/shared/components/EmptyState";
import { FormMessage } from "@/shared/components/FormMessage";
import { LoadingState } from "@/shared/components/LoadingState";
import { SecondaryButton } from "@/shared/components/SecondaryButton";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

type Page = "menu" | "personal" | "saved" | "settings" | "addBusiness" | "admin";

type Props = {
  user: User;
  onOpenNotifications?: () => void;
  onOpenInvitations?: () => void;
  onOpenReservations?: () => void;
  onOpenBusiness?: (businessId: string) => void;
  // Po ustvarjanju podjetja odpremo izbiro podjetja v ponudnikovem delu.
  onBusinessRegistered?: (businessId: string) => void;
  onOpenOffer?: (
    offer: { id: string; type: "PROMOTION" | "RESERVABLE" },
  ) => void;
};

function getInitials(profile: UserProfile | null, email: string): string {
  const initials = `${profile?.firstName.charAt(0) ?? ""}${
    profile?.lastName.charAt(0) ?? ""
  }`;

  return (initials || email.charAt(0) || "?").toUpperCase();
}

const PAGE_TITLES: Record<Exclude<Page, "menu">, string> = {
  personal: "Osebni podatki",
  saved: "Shranjene ponudbe",
  settings: "Nastavitve računa",
  addBusiness: "Dodaj podjetje",
  admin: "Administracija",
};

// Profil kot meni (po prototipu): osebni podatki, shranjene ponudbe,
// rezervacije, obvestila, povabila, nastavitve računa, moja podjetja
// in odjava. Vsaka vrstica odpre svojo podstran.
export default function ProfileScreen({
  user,
  onOpenOffer = () => {},
  onOpenInvitations,
  onOpenNotifications,
  onOpenReservations,
  onOpenBusiness = () => {},
  onBusinessRegistered,
}: Props) {
  const [page, setPage] = useState<Page>("menu");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const [notice, setNotice] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  const email = user.email ?? "";
  const passwordLogin = hasPasswordLogin(user);

  const loadAvatar = useCallback(async () => {
    try {
      setAvatarUrl(await profileImageService.getAvatar());
    } catch {
      setAvatarUrl(null);
    }
  }, []);

  useEffect(() => {
    let active = true;

    Promise.all([
      profileRepository.getMyProfile(),
      profileImageService.getAvatar().catch(() => null),
      adminRepository.isPlatformAdmin().catch(() => false),
    ])
      .then(([nextProfile, nextAvatar, nextIsAdmin]) => {
        if (!active) return;

        setProfile(nextProfile);
        setAvatarUrl(nextAvatar);
        setIsAdmin(nextIsAdmin);
        setLoadError("");
      })
      .catch((error) => {
        if (active) {
          setLoadError(
            getAuthErrorMessage(error, "Profila ni bilo mogoče naložiti."),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user.id, reloadKey]);

  function openPage(next: Page) {
    setNotice("");
    setPage(next);
  }

  async function signOut() {
    if (signingOut) return;

    setSigningOut(true);
    setSignOutError("");

    try {
      await authRepository.signOut();
    } catch (error) {
      setSignOutError(
        getAuthErrorMessage(error, "Odjava ni uspela. Poskusi znova."),
      );
      setSigningOut(false);
    }
  }

  if (loading) {
    return <LoadingState message="Nalaganje profila ..." fullScreen />;
  }

  if (!profile) {
    return (
      <View style={styles.container}>
        <EmptyState
          title="Profil ni na voljo"
          description={loadError}
          actionLabel="Poskusi znova"
          onAction={() => {
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
        />
        <View style={styles.signOutCentered}>
          <SecondaryButton
            title="Odjava"
            onPress={signOut}
            disabled={signingOut}
          />
        </View>
      </View>
    );
  }

  const fullName = `${profile.firstName} ${profile.lastName}`.trim();
  const initials = getInitials(profile, email);

  function renderPage() {
    switch (page) {
      case "personal":
        return (
          <>
            <ProfileAvatarPicker
              avatarUrl={avatarUrl}
              initials={initials}
              onChanged={loadAvatar}
            />
            <PersonalDetailsForm profile={profile as UserProfile} onSaved={setProfile} />
          </>
        );

      case "saved":
        return <SavedOffersSection onOpenOffer={onOpenOffer} />;

      case "settings":
        return (
          <>
            <EmailChangeForm
              currentEmail={email}
              requiresPassword={passwordLogin}
              pendingEmail={user.new_email}
            />

            {passwordLogin ? <PasswordChangeForm email={email} /> : (
              <ProfileSection
                title="Geslo"
                description="Prijavljaš se z Google računom, zato gesla za BigDeal nimaš. Geslo urejaš v Google računu."
              >
                {null}
              </ProfileSection>
            )}

            <ProfilePrivacySettings key={user.id} userId={user.id} />
          </>
        );

      case "addBusiness":
        return (
          <RegisterBusinessScreen
            onRegistered={(businessId) => {
              setPage("menu");
              setNotice(
                "Podjetje je oddano v preverjanje. Najdeš ga pod Moja podjetja.",
              );
              onBusinessRegistered?.(businessId);
            }}
          />
        );

      case "admin":
        return <AdminBusinessesScreen />;

      default:
        return null;
    }
  }

  if (page !== "menu") {
    return (
      <ScrollView
        key={page}
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <ProfileSubpageHeader
          title={PAGE_TITLES[page]}
          onBack={() => openPage("menu")}
        />
        {renderPage()}
      </ScrollView>
    );
  }

  const menuItems: ProfileMenuItem[] = [
    {
      key: "personal",
      icon: "user-round",
      label: "Osebni podatki",
      description: "Ime, priimek, datum rojstva in fotografija",
      onPress: () => openPage("personal"),
    },
    {
      key: "saved",
      icon: "heart",
      label: "Shranjene ponudbe",
      onPress: () => openPage("saved"),
    },
  ];

  if (onOpenReservations) {
    menuItems.push({
      key: "reservations",
      icon: "ticket",
      label: "Moje rezervacije",
      onPress: onOpenReservations,
    });
  }

  // Vrstico vidijo samo administratorji platforme.
  if (isAdmin) {
    menuItems.push({
      key: "admin",
      icon: "clipboard-list",
      label: "Administracija",
      description: "Potrjevanje podjetij",
      onPress: () => openPage("admin"),
    });
  }

  menuItems.push({
    key: "settings",
    icon: "settings",
    label: "Nastavitve računa",
    description: "E-pošta, geslo in zasebnost",
    onPress: () => openPage("settings"),
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title} accessibilityRole="header">Profil</Text>

      <View style={styles.account}>
        <View style={styles.avatar}>
          {avatarUrl
            ? (
              <Image
                source={{ uri: avatarUrl }}
                style={styles.avatarImage}
                accessibilityLabel="Profilna fotografija"
              />
            )
            : <Text style={styles.initials}>{initials}</Text>}
        </View>
        <View style={styles.accountText}>
          <Text style={styles.name}>{fullName || "Brez imena"}</Text>
          <Text style={styles.email}>{email}</Text>
          {isGoogleUser(user)
            ? <Text style={styles.badge}>Prijava z Google računom</Text>
            : null}
        </View>
      </View>

      {notice ? <FormMessage type="success" message={notice} /> : null}

      <ProfileMenu items={menuItems} />

      {onOpenNotifications && (
        <ProfileNotificationsShortcut onPress={onOpenNotifications} />
      )}
      {onOpenInvitations && (
        <ProfileInvitationsShortcut
          userId={user.id}
          onPress={onOpenInvitations}
        />
      )}

      <MyBusinessesSection
        onOpenBusiness={onOpenBusiness}
        onAddBusiness={() => openPage("addBusiness")}
      />

      {signOutError
        ? <FormMessage type="error" message={signOutError} />
        : null}

      <SecondaryButton
        title="Odjava"
        onPress={signOut}
        disabled={signingOut}
        fullWidth
      />
    </ScrollView>
  );
}

const AVATAR_SIZE = 56;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
  },
  title: { ...typography.screenTitle, color: colors.text },
  account: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: { width: "100%", height: "100%" },
  initials: { fontSize: 20, fontWeight: "700", color: colors.primary },
  accountText: { flex: 1, gap: 2, alignItems: "flex-start" },
  name: { ...typography.cardTitle, fontSize: 18, color: colors.text },
  email: { ...typography.bodySmall, color: colors.textSecondary },
  badge: {
    ...typography.caption,
    color: colors.primary,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: "hidden",
    marginTop: spacing.xs,
  },
  signOutCentered: { alignItems: "center" },
});
