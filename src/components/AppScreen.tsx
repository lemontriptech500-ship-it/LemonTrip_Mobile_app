import { Colors } from '@/constants/colors';
import { LatoTextProvider } from '@/components/ui/Text';
import { StatusBar } from 'expo-status-bar';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type AppScreenProps = ComponentProps<typeof SafeAreaView> & { headerTone?: 'brand' | 'light'; lato?: boolean };

/** Keeps the status area and page canvas consistent on every app route. */
export function AppScreen({ children, style, edges = ['top'], headerTone = 'brand', lato, ...props }: AppScreenProps) {
  const canvas = <View style={styles.canvas}>{children}</View>;
  return (
    <SafeAreaView {...props} edges={edges} style={[styles.safe, style, { backgroundColor: headerTone === 'light' ? Colors.surface : Colors.primaryDark }]}>
      <StatusBar style={headerTone === 'light' ? 'dark' : 'light'} />
      {lato ? <LatoTextProvider>{canvas}</LatoTextProvider> : canvas}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.primaryDark },
  canvas: { flex: 1, backgroundColor: Colors.background },
});
