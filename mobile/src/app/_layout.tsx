import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { NotificationProvider } from '@/features/notifications/NotificationProvider';

import { AnimatedSplashOverlay } from '@/components/animated-icon';

SplashScreen.preventAutoHideAsync();
// glavna navigacijska datoteka
export default function RootLayout() {
  
//stack omogoča da je zaslon odprt nad drugim zaslonom in da se uporabnik lahko vrne nazaj
//stack je navigacijski vsebink ki upravlja zaslone
 return (
  <ThemeProvider value={DefaultTheme}>
    <NotificationProvider>
      <AnimatedSplashOverlay />

      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />

        <Stack.Screen
          name="provider"
          options={{ headerShown: true, title: 'Ponudnik' }}
        />
      </Stack>
    </NotificationProvider>
  </ThemeProvider>
);
}
