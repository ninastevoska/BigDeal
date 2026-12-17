import { StyleSheet, View } from 'react-native';
import AppTabs from '@/components/app-tabs';
import BuyerHeader from '@/shared/components/BuyerHeader';
//skupna postavitev kupčevih zaslonov
export default function BuyerTabsLayout() {
  return (
    <View style={styles.container}>
      <BuyerHeader />
      <AppTabs />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
