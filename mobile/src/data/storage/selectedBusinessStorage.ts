import AsyncStorage from '@react-native-async-storage/async-storage';

// Zadnje izbrano podjetje v ponudnikovem delu, ločeno po uporabniku.
// Tako aplikacija ob vsakem odprtju ne sprašuje znova, katero podjetje
// uporabnik želi. Napaka pri branju ali pisanju ni usodna: uporabnik
// podjetje v tem primeru samo izbere znova.

const KEY_PREFIX = 'bigdeal:selected-business:';

export const selectedBusinessStorage = {
  async get(userId: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(KEY_PREFIX + userId);
    } catch {
      return null;
    }
  },

  async set(userId: string, businessId: string): Promise<void> {
    try {
      await AsyncStorage.setItem(KEY_PREFIX + userId, businessId);
    } catch {
      // Izbira velja vsaj do zaprtja aplikacije.
    }
  },

  async clear(userId: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(KEY_PREFIX + userId);
    } catch {
      // Ni pomembno, če brisanje ne uspe.
    }
  },
};
