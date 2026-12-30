import { useState } from 'react';

import AuthScreen from '@/features/auth/screens/Auth/AuthScreen';
import ProfileScreen from '@/features/profile/screens/Profile/ProfileScreen';
import { LoadingState } from '@/shared/components/LoadingState';
import { useAuthSession } from '@/shared/hooks/useAuthSession';

// Zavihek Profil: gost vidi prijavo in registracijo, prijavljen
// uporabnik pa svoj profil.
export default function ProfileTabScreen() {
  const { user, loading } = useAuthSession();
  // Med ponastavitvijo gesla je uporabnik že prijavljen, a mora še
  // nastaviti novo geslo, zato obrazec pustimo odprt.
  const [resetInProgress, setResetInProgress] = useState(false);

  if (loading) return <LoadingState message="Preverjanje prijave ..." fullScreen />;

  if (!user || resetInProgress) {
    return <AuthScreen onResetFlowChange={setResetInProgress} />;
  }

  // Ključ poskrbi, da se ob menjavi uporabnika profil naloži na novo.
  return <ProfileScreen key={user.id} user={user} />;
}
