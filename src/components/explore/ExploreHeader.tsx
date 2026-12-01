import { TouchableOpacity } from '@/components/ui/Pressable';
import { TextSize } from '@/constants/typography';
import { Text } from '@/components/ui/Text';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/utils/authStore';
import { blurWebNavigationFocus } from '@/utils/webNavigationFocus';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

const pageTitles: Record<string, string> = {
  '/explore': 'Explore',
  '/explore/packages': 'Packages',
  '/explore/offers': 'Offers',
  '/explore/visa': 'Visa Services',
};

export function ExploreHeader({ pathname }: { pathname: string }) {
  const user = useAuth();
  const wide = useWindowDimensions().width >= 900;
  const navigate = (route: string) => {
    blurWebNavigationFocus();
    router.navigate(route as never);
  };
  const goBack = () => {
    blurWebNavigationFocus();
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <StatusBar style="dark" />
      <View testID="explore-shared-header" style={styles.topBar}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={goBack} style={styles.topBtn}>
          <Ionicons name="arrow-back" size={22} color="#103D30" />
        </TouchableOpacity>
        <Text accessibilityRole="header" style={styles.topTitle}>{pageTitles[pathname] ?? 'Explore'}</Text>
        <View style={styles.actions}>
          {wide ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Saved places" onPress={() => navigate('/(tabs)/wishlist')} style={styles.topBtn}><Ionicons name="heart-outline" size={21} color="#103D30" /></TouchableOpacity> : null}
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings' as never)} style={[styles.topBtn, styles.settingsBtn]}>
            <Ionicons name="settings-outline" size={20} color="#103D30" />
          </TouchableOpacity>
          {wide ? user ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open profile" onPress={() => navigate('/(tabs)/profile')} style={styles.avatar}><Text style={styles.avatarText}>{user.name.charAt(0).toUpperCase()}</Text></TouchableOpacity> : <TouchableOpacity accessibilityRole="button" onPress={() => navigate('/login')} style={styles.login}><Ionicons name="person-outline" size={16} color={Colors.primaryDark} /><Text style={styles.loginText}>Login</Text></TouchableOpacity> : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

export const exploreDirectoryPaths = Object.keys(pageTitles);

const styles = StyleSheet.create({
  safeArea: { backgroundColor: Colors.surface },
  topBar: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: Colors.surface },
  topBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20 },
  settingsBtn: { backgroundColor: Colors.successSoft },
  topTitle: { flex: 1, fontFamily: 'Lato-Bold', fontSize: TextSize.title, color: '#103D30' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  avatar: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 19, backgroundColor: Colors.accent },
  avatarText: { color: Colors.primaryDark, fontFamily: 'Lato-Black', fontSize: TextSize.bodyLarge },
  login: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, borderRadius: 20, backgroundColor: Colors.accent },
  loginText: { color: Colors.primaryDark, fontFamily: 'Lato-Bold', fontSize: TextSize.body },
});
