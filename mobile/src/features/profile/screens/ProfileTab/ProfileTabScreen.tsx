import { useState } from "react";
import { useRouter } from "expo-router";

import type { OfferDetails } from "@/data/repositories/publicCatalogRepository";
import type { BuyerReservation } from "@/data/repositories/buyerReservationRepository";

import AuthScreen from "@/features/auth/screens/Auth/AuthScreen";
import PromotionDetailsScreen from "@/features/offers/screens/PromotionDetails/PromotionDetailsScreen";
import ReservableDetailsScreen from "@/features/offers/screens/ReservableDetails/ReservableDetailsScreen";
import ProfileScreen from "@/features/profile/screens/Profile/ProfileScreen";
import ReceivedInvitationsScreen from "@/features/profile/screens/ReceivedInvitations/ReceivedInvitationsScreen";
import ReservationScreen from "@/features/reservations/screens/Reservation/ReservationScreen";
import ReservationConfirmationScreen from "@/features/reservations/screens/ReservationConfirmation/ReservationConfirmationScreen";

import { LoadingState } from "@/shared/components/LoadingState";
import { useAuthSession } from "@/shared/hooks/useAuthSession";

type OpenOffer = {
  id: string;
  type: "PROMOTION" | "RESERVABLE";
};

// Zavihek Profil vsebuje osebni profil, poslovna povabila
// in dostop do shranjenih ponudb ter rezervacije.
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

  const router = useRouter();

  function backToProfile() {
    setConfirmed(null);
    setReservationOfferId(null);
    setSelectedOffer(null);
    setInvitationsUserId(null);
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

  if (invitationsUserId === user.id) {
    return (
      <ReceivedInvitationsScreen
        key={user.id}
        onBack={backToProfile}
        onOpenBusinesses={() => {
          backToProfile();
          router.navigate("/provider");
        }}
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
          router.navigate("/reservations");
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

  if (selectedOffer?.type === "RESERVABLE") {
    return (
      <ReservableDetailsScreen
        offerId={selectedOffer.id}
        onBack={backToProfile}
        onReserve={setReservationOfferId}
      />
    );
  }

  if (selectedOffer?.type === "PROMOTION") {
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
      onOpenInvitations={() =>
        setInvitationsUserId(user.id)
      }
    />
  );
}