import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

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
import { getAuthErrorMessage } from "@/features/auth/authErrors";
import { EmailChangeForm } from "@/features/profile/components/EmailChangeForm";
import { PasswordChangeForm } from "@/features/profile/components/PasswordChangeForm";
import { PersonalDetailsForm } from "@/features/profile/components/PersonalDetailsForm";
import { ProfileAvatarPicker } from "@/features/profile/components/ProfileAvatarPicker";
import { ProfileSection } from "@/features/profile/components/ProfileSection";
import { SavedOffersSection } from "@/features/profile/components/SavedOffersSection";
import { ProfileInvitationsShortcut } from "@/features/profile/components/ProfileInvitationsShortcut";
import { ProfilePrivacySettings } from "@/features/profile/components/ProfilePrivacySettings";
import { ProfileNotificationsShortcut } from "@/features/profile/components/ProfileNotificationsShortcut";
import { profileImageService } from "@/services/profileImageService";
import { EmptyState } from "@/shared/components/EmptyState";
import { FormMessage } from "@/shared/components/FormMessage";
import { LoadingState } from "@/shared/components/LoadingState";
import { SecondaryButton } from "@/shared/components/SecondaryButton";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

type Props = {
  user: User;
  onOpenNotifications?: () => void;
  onOpenInvitations?: () => void;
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

// Upravljanje uporabniškega profila: fotografija, ime in priimek,
// datum rojstva, shranjene ponudbe, e-poštni naslov, geslo in odjava.
export default function ProfileScreen({
  user,
  onOpenOffer = () => {},
  onOpenInvitations,
  onOpenNotifications,
}: Props) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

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
    ])
      .then(([nextProfile, nextAvatar]) => {
        if (!active) return;

        setProfile(nextProfile);
        setAvatarUrl(nextAvatar);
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

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <ProfileAvatarPicker
          avatarUrl={avatarUrl}
          initials={getInitials(profile, email)}
          onChanged={loadAvatar}
        />
        <Text style={styles.name}>{fullName || "Brez imena"}</Text>
        <Text style={styles.email}>{email}</Text>
        {isGoogleUser(user)
          ? <Text style={styles.badge}>Prijava z Google računom</Text>
          : null}
      </View>

      {onOpenNotifications && (
        <ProfileNotificationsShortcut
          onPress={onOpenNotifications}
        />
      )}
      {onOpenInvitations && (
        <ProfileInvitationsShortcut
          userId={user.id}
          onPress={onOpenInvitations}
        />
      )}
      <SavedOffersSection onOpenOffer={onOpenOffer} />

      <PersonalDetailsForm profile={profile} onSaved={setProfile} />
      <ProfilePrivacySettings key={user.id} userId={user.id} />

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
  header: {
    alignItems: "center",
    gap: spacing.xs,
    paddingVertical: spacing.md,
  },
  name: {
    ...typography.sectionTitle,
    color: colors.text,
    textAlign: "center",
    marginTop: spacing.sm,
  },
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
