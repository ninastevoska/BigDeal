import { NativeTabs } from 'expo-router/native-tabs';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';

import {
  useNotifications,
} from '@/features/notifications/NotificationProvider';

export default function AppTabs() {
  const scheme = useColorScheme();

  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const { unreadCount } = useNotifications();

  return (
    <NativeTabs
      backgroundColor={colors.background}
      indicatorColor={colors.backgroundElement}
      labelStyle={{ selected: { color: colors.text } }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Domov</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="home" sf="house" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="map">
        <NativeTabs.Trigger.Label>Zemljevid</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="map" sf="map" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="reservations">
        <NativeTabs.Trigger.Label>Rezervacije</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="confirmation_number" sf="ticket" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profil</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="person" sf="person.crop.circle" />

        {unreadCount > 0 && (
          <NativeTabs.Trigger.Badge>
            {String(unreadCount)}
          </NativeTabs.Trigger.Badge>
        )}
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}