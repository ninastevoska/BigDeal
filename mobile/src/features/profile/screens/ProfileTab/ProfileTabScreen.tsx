import { useState } from 'react';
import { useRouter } from 'expo-router';

import type {
  OfferDetails,
} from '@/data/repositories/publicCatalogRepository';

import type {
  BuyerReservation,
} from '@/data/repositories/buyerReservationRepository';

import type {
  AppNotification,
  NotificationType,
} from '@/data/repositories/notificationRepository';

import { wantsBusinessSetup } from '@/data/repositories/authRepository';
import AuthScreen from '@/features/auth/screens/Auth/AuthScreen';
import ProviderOnboardingScreen from
  '@/features/provider/screens/ProviderOnboarding/ProviderOnboardingScreen';

import PromotionDetailsScreen from
  '@/features/offers/screens/PromotionDetails/PromotionDetailsScreen';

import ReservableDetailsScreen from
  '@/features/offers/screens/ReservableDetails/ReservableDetailsScreen';

import ProfileScreen from
  '@/features/profile/screens/Profile/ProfileScreen';

import ReceivedInvitationsScreen from
  '@/features/profile/screens/ReceivedInvitations/ReceivedInvitationsScreen';

import ReservationScreen from
  '@/features/reservations/screens/Reservation/ReservationScreen';

import ReservationDetailsScreen from
  '@/features/reservations/screens/ReservationDetails/ReservationDetailsScreen';

import ReservationConfirmationScreen from
  '@/features/reservations/screens/ReservationConfirmation/ReservationConfirmationScreen';

import NotificationsScreen from
  '@/features/notifications/screens/NotificationsScreen';

import { LoadingState } from '@/shared/components/LoadingState';
import { useAuthSession } from '@/shared/hooks/useAuthSession';


type OpenOffer = {
  id: string;
  type: 'PROMOTION' | 'RESERVABLE';
};

type OpenReservation = {
  userId: string;
  reservationId: string;
};

// Obvestila, ki so namenjena kupcem in se nanašajo
// na njihove lastne rezervacije.
const buyerReservationNotificationTypes =
  new Set<NotificationType>([
    'RESERVATION_CONFIRMED',
    'RESERVATION_REMINDER',
    'RESERVATION_CANCELLED_BY_PROVIDER',
    'RESERVATION_COMPLETED',
    'RESERVATION_EXPIRED',
  ]);


export default function ProfileTabScreen() {
  const { user, loading } = useAuthSession();

  const [resetInProgress, setResetInProgress] =
    useState(false);

  const [selectedOffer, setSelectedOffer] =
    useState<OpenOffer | null>(null);

  const [reservationOfferId, setReservationOfferId] =
    useState<string | null>(null);

  const [confirmed, setConfirmed] = useState<{
    reservation: BuyerReservation;
    offer: OfferDetails;
  } | null>(null);

  const [invitationsUserId, setInvitationsUserId] =
    useState<string | null>(null);

  const [selectedInvitationId, setSelectedInvitationId] =
    useState<string | null>(null);

  const [notificationsUserId, setNotificationsUserId] =
    useState<string | null>(null);

  const [notificationReservation, setNotificationReservation] =
    useState<OpenReservation | null>(null);

  // Korak »Ustvari svoje podjetje« po registraciji prikažemo enkrat.
  const [onboardingClosedFor, setOnboardingClosedFor] =
    useState<string | null>(null);

  const router = useRouter();


  function backToProfile() {
    setConfirmed(null);
    setReservationOfferId(null);
    setSelectedOffer(null);
    setInvitationsUserId(null);
    setSelectedInvitationId(null);
    setNotificationsUserId(null);
    setNotificationReservation(null);
  }


  function openInvitations(
    invitationId: string | null = null
  ) {
    if (!user) return;

    setSelectedInvitationId(invitationId);
    setInvitationsUserId(user.id);
  }


  function closeInvitations() {
    setInvitationsUserId(null);
    setSelectedInvitationId(null);
  }


  function closeNotificationReservation() {
    setNotificationReservation(null);
  }


  // Odpiranje vsebine, povezane z obvestilom.
  function openNotification(
    notification: AppNotification
  ): boolean {
    if (!user) return false;

    // Neposredno odpiranje poslovnega povabila.
    if (notification.type === 'INVITATION_RECEIVED') {
      const metadata = notification.metadata;

      const invitationId =
        metadata !== null &&
        typeof metadata === 'object' &&
        !Array.isArray(metadata) &&
        typeof metadata.invitation_id === 'string'
          ? metadata.invitation_id
          : null;

      openInvitations(invitationId);

      return true;
    }

    // Neposredno odpiranje kupčeve rezervacije.
    if (
      buyerReservationNotificationTypes.has(
        notification.type
      ) &&
      notification.reservationId
    ) {
      setNotificationReservation({
        userId: user.id,
        reservationId: notification.reservationId,
      });

      return true;
    }

    // Za obvestila brez podprte navigacije
    // prikažemo podrobnosti obvestila.
    return false;
  }


  if (loading) {
    return (
      <LoadingState
        message="Preverjanje prijave ..."
        fullScreen
      />
    );
  }


  if (!user || resetInProgress) {
    return (
      <AuthScreen
        onResetFlowChange={setResetInProgress}
      />
    );
  }


  if (
    wantsBusinessSetup(user) &&
    onboardingClosedFor !== user.id
  ) {
    return (
      <ProviderOnboardingScreen
        onSkip={() => setOnboardingClosedFor(user.id)}
        onCreated={() => {
          setOnboardingClosedFor(user.id);
          router.navigate({
            pathname: '/provider',
            params: { picker: '1' },
          });
        }}
      />
    );
  }


  if (invitationsUserId === user.id) {
    return (
      <ReceivedInvitationsScreen
        key={`${user.id}:${selectedInvitationId ?? 'list'}`}
        initialInvitationId={selectedInvitationId}
        onBack={closeInvitations}
        onOpenBusinesses={() => {
          backToProfile();
          router.navigate('/provider');
        }}
      />
    );
  }


  // Rezervacija, odprta neposredno iz obvestila.
  // Ob vrnitvi ponovno prikažemo center obvestil.
  if (notificationReservation?.userId === user.id) {
    return (
      <ReservationDetailsScreen
        key={`${user.id}:${notificationReservation.reservationId}`}
        reservationId={notificationReservation.reservationId}
        onBack={closeNotificationReservation}
        onCancelled={closeNotificationReservation}
      />
    );
  }


  if (notificationsUserId === user.id) {
    return (
      <NotificationsScreen
        key={user.id}
        userId={user.id}
        onBack={backToProfile}
        onOpenNotification={openNotification}
      />
    );
  }


  if (confirmed) {
    return (
      <ReservationConfirmationScreen
        reservation={confirmed.reservation}
        offer={confirmed.offer}
        onBackToOffers={backToProfile}
        onOpenReservations={() => {
          backToProfile();
          router.navigate('/reservations');
        }}
      />
    );
  }


  if (reservationOfferId !== null) {
    return (
      <ReservationScreen
        offerId={reservationOfferId}
        onBack={() => setReservationOfferId(null)}
        onSuccess={(reservation, offer) =>
          setConfirmed({ reservation, offer })
        }
      />
    );
  }


  if (selectedOffer?.type === 'RESERVABLE') {
    return (
      <ReservableDetailsScreen
        offerId={selectedOffer.id}
        onBack={backToProfile}
        onReserve={setReservationOfferId}
      />
    );
  }


  if (selectedOffer?.type === 'PROMOTION') {
    return (
      <PromotionDetailsScreen
        offerId={selectedOffer.id}
        onBack={backToProfile}
      />
    );
  }


  return (
    <ProfileScreen
      key={user.id}
      user={user}
      onOpenOffer={setSelectedOffer}
      onOpenInvitations={() => openInvitations()}
      onOpenNotifications={() =>
        setNotificationsUserId(user.id)
      }
      onOpenReservations={() => router.navigate('/reservations')}
      onOpenBusiness={businessId =>
        router.navigate({
          pathname: '/provider',
          params: { businessId },
        })
      }
      onBusinessRegistered={() =>
        router.navigate({
          pathname: '/provider',
          params: { picker: '1' },
        })
      }
    />
  );
}