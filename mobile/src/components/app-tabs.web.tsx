import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type TabButtonProps = TabTriggerSlotProps & { icon: string };
//komponenta Tabs iz expo-router/ui
//za spletni brskalnik; prilagojena navigacijska vrstica; deluje tako da preklapljamo med spletnimi potmi
function TabButton({ icon, children, isFocused, ...props }: TabButtonProps) {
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
      <Text style={styles.icon}>{icon}</Text>
      <Text style={[styles.label, isFocused && styles.selectedLabel]}>
        {children}
      </Text>
    </Pressable>
  );
}


export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />

      <TabList style={styles.bottomBar}>
        <TabTrigger name="home" href="/" asChild>
          <TabButton icon="⌂">Domov</TabButton>
        </TabTrigger>

        <TabTrigger name="map" href="/map" asChild>
          <TabButton icon="⌖">Zemljevid</TabButton>
        </TabTrigger>

        <TabTrigger name="reservations" href="/reservations" asChild>
          <TabButton icon="▣">Rezervacije</TabButton>
        </TabTrigger>

        <TabTrigger name="profile" href="/profile" asChild>
          <TabButton icon="♙">Profil</TabButton>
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
  },
  selectedTab: { backgroundColor: colors.accentSoft },
  pressed: { opacity: 0.6 },
  icon: { fontSize: 22, color: colors.primary },
  label: { fontSize: 12, color: colors.textSecondary },
  selectedLabel: { color: colors.primary, fontWeight: '700' },
});
