import { Text } from '@/components/ui/Text';
import { Brand } from '@/constants/colors';
import { getUser, restoreSession } from '@/utils/authStore';
import { router } from 'expo-router';
import LottieView from 'lottie-react-native';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Lottie splash animation from assets/images. It plays once; the app opens when it ends
// (or after MAX_SPLASH_DURATION if the finish callback never fires).
const SPLASH_ANIMATION = require('../../assets/images/lemontrip_splash.json');
const MAX_SPLASH_DURATION = 6000;

export default function LaunchScreen() {
  const [spin] = useState(() => new Animated.Value(0));
  const insets = useSafeAreaInsets();
  const finishSplash = useRef<() => void>(() => {});

  useEffect(() => {
    let active = true;
    let sessionReady = false;
    let splashDone = false;
    let navigated = false;

    spin.setValue(0);
    const spinner = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
        isInteraction: false,
      }),
    );
    spinner.start();

    // Navigate only once both the splash and the session restore are done.
    const navigate = () => {
      if (!active || !sessionReady || !splashDone || navigated) return;
      navigated = true;
      router.replace(getUser() ? '/(tabs)/home' : '/login');
    };

    finishSplash.current = () => {
      splashDone = true;
      navigate();
    };

    const fallbackTimer = setTimeout(() => finishSplash.current(), MAX_SPLASH_DURATION);

    void restoreSession()
      .catch((error) => console.warn('Session restore failed', error))
      .finally(() => {
        sessionReady = true;
        navigate();
      });

    return () => {
      active = false;
      clearTimeout(fallbackTimer);
      spinner.stop();
    };
  }, [spin]);

  const spinRotation = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      <LottieView
        source={SPLASH_ANIMATION}
        autoPlay
        loop={false}
        resizeMode="contain"
        style={styles.animation}
        webStyle={{ width: '100%', aspectRatio: 1 }}
        onAnimationFinish={() => finishSplash.current()}
        accessibilityLabel="LemonTrip"
      />
      <View style={[styles.loadingRow, { bottom: insets.bottom + 32 }]}>
        <Animated.View style={[styles.spinner, { transform: [{ rotate: spinRotation }] }]} />
        <Text style={styles.tagline}>Travel smarter. Travel better.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  animation: { width: '100%', aspectRatio: 1 },
  loadingRow: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
    gap: 20,
  },
  spinner: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: 'rgba(15,61,46,0.16)',
    borderTopColor: Brand.forest,
    borderRightColor: Brand.forest,
    borderLeftColor: Brand.forest,
  },
  tagline: {
    color: '#0F5A44',
    fontFamily: 'Lato-Regular',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});