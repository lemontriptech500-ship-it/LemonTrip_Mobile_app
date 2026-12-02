import { Text } from '@/components/ui/Text';
import { Brand } from '@/constants/colors';
import { getUser, restoreSession } from '@/utils/authStore';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const MIN_SPLASH_DURATION = 900;
const LEMON_SIZE = 42;

export default function LaunchScreen() {
  const [spin] = useState(() => new Animated.Value(0));
  const insets = useSafeAreaInsets();

  useEffect(() => {
    let active = true;
    let sessionReady = false;
    let displayTimeElapsed = false;
    let navigated = false;
    spin.setValue(0);
    const spinner = Animated.loop(Animated.timing(spin, {
      toValue: 1,
      duration: 900,
      easing: Easing.linear,
      useNativeDriver: true,
      isInteraction: false,
    }));
    spinner.start();

    const navigate = () => {
      if (!active || !sessionReady || !displayTimeElapsed || navigated) return;
      navigated = true;
      router.replace(getUser() ? '/(tabs)/home' : '/login');
    };

    const displayTimer = setTimeout(() => {
      displayTimeElapsed = true;
      navigate();
    }, MIN_SPLASH_DURATION);

    void restoreSession().then(() => {
      sessionReady = true;
      navigate();
    });

    return () => {
      active = false;
      clearTimeout(displayTimer);
      spinner.stop();
    };
  }, [spin]);

  const spinRotation = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View style={styles.container}>
      <View style={styles.brandRow} accessible accessibilityLabel="LemonTrip">
        <Text style={styles.brandText}>Lemon</Text>
        <Image
          source={require('../../assets/images/lemon-cutout.png')}
          style={styles.lemon}
          contentFit="contain"
          accessibilityLabel="Lemon"
        />
        <Text style={styles.brandText}>trip</Text>
      </View>
      <View style={[styles.loadingRow, { bottom: insets.bottom + 32 }]}>
        <Animated.View style={[styles.spinner, { transform: [{ rotate: spinRotation }] }]} />
        <Text style={styles.tagline}>Travel smarter. Travel better.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brandText: { color: Brand.forest, fontFamily: 'Lato-Bold', fontSize: 36, lineHeight: 44 },
  lemon: { width: LEMON_SIZE, height: LEMON_SIZE },
  loadingRow: { position: 'absolute', left: 20, right: 20, alignItems: 'center', gap: 20 },
  spinner: { width: 32, height: 32, borderWidth: 3, borderColor: 'rgba(15,61,46,0.16)', borderTopColor: Brand.forest, borderLeftColor: Brand.forest, borderRightColor: Brand.forest, borderRadius: 16 },
  tagline: { color: '#0F5A44', fontFamily: 'Lato-Regular', fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
