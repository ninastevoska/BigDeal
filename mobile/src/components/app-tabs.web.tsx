import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  type TabTriggerSlotProps,
} from 'expo-router/ui';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  useNotifications,
} from '@/features/notifications/NotificationProvider';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';


type TabButtonProps = TabTriggerSlotProps & {
  icon: string;
  unreadCount?: number;
};


function TabButton({
  icon,
  children,
  isFocused,
  unreadCount = 0,
  ...props
}: TabButtonProps) {
  return (
    <Pressable
      {...props}
      ref={undefined}
      style={({ pressed }) => [
        styles.tab,
        isFocused && styles.selectedTab,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.iconWrapper}>
        <Text style={styles.icon}>
          {icon}
        </Text>

        {unreadCount > 0 && (
          <View
            style={[
              styles.badge,
              {
                width: Math.max(
                  19,
                  String(unreadCount).length * 7 + 12
                ),
                borderColor: isFocused
                  ? colors.accentSoft
                  : colors.surface,
              },
            ]}
          >
            <Text style={styles.badgeText}>
              {unreadCount}
            </Text>
          </View>
        )}
      </View>

      <Text
        style={[
          styles.label,
          isFocused && styles.selectedLabel,
        ]}
      >
        {children}
      </Text>
    </Pressable>
  );
}


export default function AppTabs() {
  const { unreadCount } = useNotifications();

  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />

      <TabList style={styles.bottomBar}>
        <TabTrigger
          name="home"
          href="/"
          asChild
        >
          <TabButton icon="⌂">
            Domov
          </TabButton>
        </TabTrigger>

        <TabTrigger
          name="map"
          href="/map"
          asChild
        >
          <TabButton icon="⌖">
            Zemljevid
          </TabButton>
        </TabTrigger>

        <TabTrigger
          name="reservations"
          href="/reservations"
          asChild
        >
          <TabButton icon="▣">
            Rezervacije
          </TabButton>
        </TabTrigger>

        <TabTrigger
          name="profile"
          href="/profile"
          asChild
        >
          <TabButton
            icon="♙"
            unreadCount={unreadCount}
          >
            Profil
          </TabButton>
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}


const styles = StyleSheet.create({
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    width: '100%',
  },

  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    gap: 2,
    borderRadius: 12,
    overflow: 'visible',
  },

  selectedTab: {
    backgroundColor: colors.accentSoft,
  },

  pressed: {
    opacity: 0.6,
  },

  iconWrapper: {
    position: 'relative',
    width: 28,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },

  icon: {
    fontSize: 22,
    color: colors.primary,
  },

  label: {
    fontSize: 12,
    color: colors.textSecondary,
  },

  selectedLabel: {
    color: colors.primary,
    fontWeight: '700',
  },

  badge: {
    position: 'absolute',
    top: -6,
    left: 20,
    height: 19,
    borderRadius: 10,
    borderWidth: 2,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },

  badgeText: {
    color: colors.textInverse,
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 12,
  },
});