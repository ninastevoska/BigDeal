import { Platform, Share } from 'react-native';
// platform omogoča preverjanje na kateri platformi se izvaja aplikacija
// share omogoča uporabo sistemskega menija za deljenje na mobilnih napravah, na primer prek whatsappa, sms ali el. pošte

// Deljenje ne zahteva prijave. Trenutno delimo besedilo, ker ponudbe
// še nimajo lastnih URL-poti, ki bi odprle podrobnosti.
export type ShareOfferResult = 'shared' | 'copied' | 'cancelled' | 'unavailable';//unavailable - deljenje oziroma kopiranje ni bilo mogoče
//katere lastnosti lahko foo vrne; shared - deljenje, copied - besedilo kopirano v odložišče, cancelled - uporabnik je preklical deljenje; 

type WebShareNavigator = {
  share?: (data: { title: string; text: string }) => Promise<void>;
  clipboard?: { writeText: (text: string) => Promise<void> };
};

export async function shareBigDealOffer(
  title: string,
  businessName: string,
): Promise<ShareOfferResult> {
  const message = `${title} – ${businessName} | BigDeal`;

  if (Platform.OS === 'web') {
    // Klic se izvede šele ob kliku, ne med strežniškim izrisom.
    const webNavigator: WebShareNavigator | null =
      typeof navigator === 'undefined'
        ? null
        : (navigator as unknown as WebShareNavigator);

    if (webNavigator?.share) {
      try {
        await webNavigator.share({ title, text: message });
        return 'shared';
      } catch (error) {
        // Če uporabnik zapre meni, tega ne obravnavamo kot napako.
        if (error instanceof Error && error.name === 'AbortError') {
          return 'cancelled';
        }
        // Če brskalnik ne uspe deliti, poskusimo kopiranje.
      }
    }

    if (webNavigator?.clipboard?.writeText) {
      try {
        await webNavigator.clipboard.writeText(message);
        return 'copied';
      } catch {
        return 'unavailable';
      }
    }

    return 'unavailable';
  }

  try {
    const result = await Share.share({ message });
    return result.action === Share.dismissedAction ? 'cancelled' : 'shared';
  } catch {
    return 'unavailable';
  }
}
