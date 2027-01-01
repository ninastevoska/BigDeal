import { useState } from 'react';
import { useRouter } from 'expo-router';

import type {
  BuyerReservation,
} from '@/data/repositories/buyerReservationRepository';

import type {
  OfferDetails,
} from '@/data/repositories/publicCatalogRepository';

import AuthScreen from '@/features/auth/screens/Auth/AuthScreen';

import ReservableDetailsScreen from '@/features/offers/screens/ReservableDetails/ReservableDetailsScreen';

import { useAuthSession } from '@/shared/hooks/useAuthSession';
import { LoadingState } from '@/shared/components/LoadingState';

import MyReservationsScreen, {
  type ReservationFilter,
} from '../MyReservations/MyReservationsScreen';

import ReservationDetailsScreen from '../ReservationDetails/ReservationDetailsScreen';
import ReservationScreen from '../Reservation/ReservationScreen';
import ReservationConfirmationScreen from '../ReservationConfirmation/ReservationConfirmationScreen';

type ConfirmedReservation = {
  reservation: BuyerReservation;
  offer: OfferDetails;
};

// Navigacija med rezervacijami in pripadajočimi ponudbami.
function ReservationsContent() {
  const router = useRouter();

  const [filter, setFilter] =
    useState<ReservationFilter>('active');

  const [selectedReservationId, setSelectedReservationId] =
    useState<string | null>(null);

  const [selectedOfferId, setSelectedOfferId] =
    useState<string | null>(null);

  const [reservationOfferId, setReservationOfferId] =
    useState<string | null>(null);

  const [confirmedReservation, setConfirmedReservation] =
    useState<ConfirmedReservation | null>(null);

  function handleCancelled() {
    setSelectedReservationId(null);
    setFilter('past');
  }

  // Zapremo postopek ponovne rezervacije.
  function closeOfferFlow() {
    setConfirmedReservation(null);
    setReservationOfferId(null);
    setSelectedOfferId(null);
  }

  function handleReservationSuccess(
    reservation: BuyerReservation,
    offer: OfferDetails
  ) {
    setConfirmedReservation({
      reservation,
      offer,
    });
  }

  // Po uspešni rezervaciji odpremo aktivne rezervacije.
  function openActiveReservations() {
    closeOfferFlow();
    setFilter('active');
  }

  if (confirmedReservation) {
    return (
      <ReservationConfirmationScreen
        reservation={confirmedReservation.reservation}
        offer={confirmedReservation.offer}
        onOpenReservations={openActiveReservations}
        onBackToOffers={() => {
          closeOfferFlow();
          setFilter('active');
          router.navigate('/');
        }}
      />
    );
  }

  if (reservationOfferId !== null) {
    return (
      <ReservationScreen
        offerId={reservationOfferId}
        onBack={() => setReservationOfferId(null)}
        onSuccess={handleReservationSuccess}
      />
    );
  }

  // Iz pretekle rezervacije odpremo originalno ponudbo.
  if (selectedOfferId !== null) {
    return (
      <ReservableDetailsScreen
        offerId={selectedOfferId}
        onBack={closeOfferFlow}
        onReserve={setReservationOfferId}
      />
    );
  }

  if (selectedReservationId !== null) {
    return (
      <ReservationDetailsScreen
        reservationId={selectedReservationId}
        onBack={() => setSelectedReservationId(null)}
        onCancelled={handleCancelled}
      />
    );
  }

  return (
    <MyReservationsScreen
      filter={filter}
      onFilterChange={setFilter}
      onOpenReservation={reservation =>
        setSelectedReservationId(reservation.id)
      }
      onOpenOffer={setSelectedOfferId}
      onExploreOffers={() => router.navigate('/')}
    />
  );
}

// Gost vidi prijavo, prijavljen uporabnik pa svoje rezervacije.
export default function ReservationsTabScreen() {
  const { user, loading } = useAuthSession();

  const [resetInProgress, setResetInProgress] =
    useState(false);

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
        description="Prijavi se za pregled in upravljanje svojih rezervacij."
        onResetFlowChange={setResetInProgress}
      />
    );
  }

  // Ob menjavi uporabnika se stanje rezervacij ponastavi.
  return <ReservationsContent key={user.id} />;
}