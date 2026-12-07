import { useAppLanguage } from '@/utils/intl';
import { Alert } from '@/components/ui/Alert';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { TextSize } from '@/constants/typography';
import { Text } from '@/components/ui/Text';
import { Colors } from '@/constants/colors';
import { Ui } from '@/constants/theme';
import { logout, useAuth } from '@/utils/authStore';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { AppScreen as SafeAreaView } from '@/components/AppScreen';

// Inter (static weights, loaded in app/_layout.tsx).
const INTER = { regular: 'Lato-Regular', medium: 'Lato-Regular', semibold: 'Lato-Bold', bold: 'Lato-Bold', extrabold: 'Lato-Black' } as const;
const BRAND = '#103D30';
const GRAY = '#6B7280';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
type Item = { title: string; detail?: string; icon: IconName; route: string };

const travelLinks: Item[] = [
  { title: 'My Trips', icon: 'briefcase-outline', route: '/(tabs)/bookings' },
  { title: 'Saved Places', icon: 'heart-outline', route: '/(tabs)/wishlist' },
  { title: 'Visa Updates', icon: 'document-text-outline', route: '/(tabs)/explore/visa/applications' },
  { title: 'Offers', icon: 'pricetag-outline', route: '/offers' },
  { title: 'Packages', detail: 'Browse curated holiday journeys', icon: 'sunny-outline', route: '/(tabs)/explore/packages' },
];

const accountLinks: Item[] = [
  { title: 'Personal Information', detail: 'Manage your contact details', icon: 'person-outline', route: '/manage/personal-information' },
  { title: 'Wallet', detail: 'Balance and transactions on LemonTrip', icon: 'wallet-outline', route: '/wallet' },
  { title: 'Payment Methods', detail: 'Choose how to pay', icon: 'card-outline', route: '/wallet/payment-methods' },
  { title: 'Saved Searches', detail: 'Pick up where you left off', icon: 'bookmark-outline', route: '/manage/saved-searches' },
];

const serviceLinks: Item[] = [
  { title: 'Travel Services', detail: 'Flights, hotels, trains, buses, holidays and visas', icon: 'airplane-outline', route: '/services' },
  { title: 'Co-Travellers', detail: 'Add, remove and update your traveller list', icon: 'people-outline', route: '/manage/travellers' },
  { title: 'Travel Assistant', detail: 'One assistant for every service', icon: 'headset-outline', route: '/assistant' },
  { title: 'About LemonTrip', detail: 'Travel smarter. Travel better.', icon: 'information-circle-outline', route: '/manage/about' },
  { title: 'Visa Services', detail: 'Get help planning your next trip', icon: 'earth-outline', route: '/(tabs)/explore/visa' },
];

const supportLinks: Item[] = [
  { title: 'Help & Support', detail: 'FAQs, contact support, and request updates', icon: 'help-circle-outline', route: '/help' },
  { title: 'Notifications', detail: 'Updates about your journeys', icon: 'notifications-outline', route: '/notifications' },
  { title: 'Settings', detail: 'Preferences, privacy and app settings', icon: 'settings-outline', route: '/settings' },
];

function Section({ title, items }: { title: string; items: Item[] }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>
        {items.map((item, index) => (
          <TouchableOpacity
            key={item.title}
            accessibilityRole="button"
            onPress={() => router.push(item.route as never)}
            style={[styles.row, index < items.length - 1 && styles.rowDivider]}
            activeOpacity={0.75}>
            <View style={styles.rowIcon}><Ionicons name={item.icon} size={26} color="#4A4A4A" /></View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>{item.title}</Text>
              {item.detail ? <Text style={styles.rowDetail}>{item.detail}</Text> : null}
            </View>
            <Ionicons name="chevron-forward" size={20} color="#1E8E3E" />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  useAppLanguage();
  const user = useAuth();
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'G';

  const confirmLogout = () => {
    Alert.alert('Log out?', 'You will be signed out on this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => { logout(); router.replace('/(tabs)/home' as never); } },
    ]);
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/home' as never);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']} headerTone="light">
      <View style={styles.root}>
        <View style={styles.header}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={goBack} style={styles.backButton} activeOpacity={0.8}>
            <Ionicons name="arrow-back" size={22} color={BRAND} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Profile</Text>
          <View style={styles.backButton} />
        </View>

        <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
          <View style={styles.content}>

          {user ? (
            <TouchableOpacity accessibilityRole="button" onPress={() => router.push('/manage/personal-information' as never)} style={styles.userCard} activeOpacity={0.85}>
              <View style={styles.avatarWrap}>
                <View style={styles.avatar}><Text style={styles.avatarText}>{initial}</Text></View>
                <View style={styles.cameraBadge}><Ionicons name="camera" size={12} color={Colors.white} /></View>
              </View>
              <View style={styles.userCopy}>
                <Text style={styles.userName} numberOfLines={1}>{(user.name ?? 'Traveller').toUpperCase()}</Text>
                <Text style={styles.userEmail} numberOfLines={1}>{user.email}</Text>
                <View style={styles.memberPill}><MaterialCommunityIcons name="crown" size={13} color="#000000" /><Text style={styles.memberPillText}>LemonTrip Member</Text></View>
              </View>
              <Ionicons name="chevron-forward" size={22} color="#1E8E3E" />
            </TouchableOpacity>
          ) : (
            <View style={styles.userCard}>
              <View style={styles.userCopy}>
                <Text style={styles.userName}>WELCOME</Text>
                <Text style={styles.userEmail}>Sign in to keep your trips together</Text>
              </View>
              <TouchableOpacity accessibilityRole="button" onPress={() => router.push('/login')} style={styles.signInButton} activeOpacity={0.85}>
                <Text style={styles.exploreButtonText}>Sign in</Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity accessibilityRole="button" onPress={() => router.push('/(tabs)/explore')} style={styles.plan} activeOpacity={0.9}>
            <View style={styles.planIcon}><Ionicons name="airplane" size={26} color="#1E8E3E" /></View>
            <View style={styles.planSep} />
            <View style={styles.rowCopy}>
              <Text style={styles.planTitle}>Planning a trip?</Text>
              <Text style={styles.planText}>Explore destinations, book flights, hotels and more on LemonTrip.</Text>
            </View>
            <View style={styles.planBtn}><Text style={styles.planBtnText}>Explore</Text><Ionicons name="arrow-forward" size={14} color="#1E8E3E" /></View>
          </TouchableOpacity>
          <Section title="My Travel" items={travelLinks} />
          <Section title="Account & Payments" items={accountLinks} />
          <Section title="Travel & Services" items={serviceLinks} />
          <Section title="Support & Settings" items={supportLinks} />

          {user ? (
            <TouchableOpacity accessibilityRole="button" onPress={confirmLogout} style={styles.logoutButton} activeOpacity={0.8}>
              <Ionicons name="log-out-outline" size={20} color={Colors.error} />
              <Text style={styles.logoutText}>Log Out</Text>
            </TouchableOpacity>
          ) : null}

          <Text style={styles.footer}>LemonTrip. Made for the way you travel.</Text>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  page: { paddingBottom: 32 },
  content: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 10 },

  header: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: Colors.surface },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20 },
  headerTitle: { flex: 1, textAlign: 'center', color: '#000000', fontFamily: INTER.bold, fontSize: TextSize.heading },

  userCard: { ...Ui.card, marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  avatarWrap: { width: 60, height: 60 },
  avatar: { width: 60, height: 60, alignItems: 'center', justifyContent: 'center', borderRadius: 30, backgroundColor: GRAY },
  avatarText: { color: Colors.white, fontFamily: INTER.extrabold, fontSize: TextSize.displaySmall },
  cameraBadge: { position: 'absolute', right: -3, bottom: -3, width: 24, height: 24, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: GRAY, borderWidth: 2, borderColor: Colors.white },
  userCopy: { flex: 1, minWidth: 0 },
  userName: { color: '#000000', fontFamily: INTER.extrabold, fontSize: 14 },
  userEmail: { color: Colors.textLight, fontFamily: INTER.regular, fontSize: TextSize.caption, marginTop: 2 },
  memberPill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: Colors.accent },
  memberPillText: { color: BRAND, fontFamily: INTER.bold, fontSize: TextSize.micro },

  banner: { marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16, borderRadius: 24, backgroundColor: '#DCEBE5', overflow: 'hidden', shadowColor: BRAND, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 3 },
  bannerCopy: { flex: 1, minWidth: 0 },
  bannerTitle: { color: BRAND, fontFamily: INTER.extrabold, fontSize: TextSize.title },
  bannerText: { color: '#3C4A45', fontFamily: INTER.regular, fontSize: TextSize.caption, lineHeight: 17, marginTop: 4 },
  bannerArt: { width: 110, height: 80 },
  exploreButton: { alignSelf: 'flex-start', minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, paddingLeft: 16, paddingRight: 4, paddingVertical: 3, borderRadius: 999, backgroundColor: BRAND },
  signInButton: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 999, backgroundColor: BRAND },
  exploreButtonText: { color: Colors.white, fontFamily: INTER.extrabold, fontSize: 13 },
  exploreArrow: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: Colors.white },

  section: { marginTop: 20 },
  plan: { ...Ui.card, marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  planIcon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#E8F5EC' },
  planSep: { width: 1, alignSelf: 'stretch', backgroundColor: '#E1E6E3' },
  planTitle: { color: '#000000', fontFamily: INTER.bold, fontSize: 14 },
  planText: { color: Colors.textLight, fontFamily: INTER.regular, fontSize: TextSize.caption, lineHeight: 15, marginTop: 2 },
  planBtn: { width: 92, flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 10, borderWidth: 1.5, borderColor: '#1E8E3E' },
  planBtnText: { flex: 1, color: '#1E8E3E', fontFamily: INTER.bold, fontSize: 11 },
  sectionTitle: { color: '#000000', fontFamily: INTER.extrabold, fontSize: TextSize.title, marginBottom: 10, marginHorizontal: 4 },
  card: { ...Ui.card, overflow: 'hidden', paddingHorizontal: 12, borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: '#EDF1EF' },
  rowIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  rowCopy: { flex: 1, minWidth: 0 },
  rowTitle: { color: '#000000', fontFamily: INTER.bold, fontSize: 14 },
  rowDetail: { color: Colors.textLight, fontFamily: INTER.regular, fontSize: TextSize.caption, lineHeight: 16, marginTop: 2 },

  logoutButton: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, marginTop: 20, borderRadius: 16, borderWidth: 1.5, borderColor: '#F2B8B8', backgroundColor: '#FDECEC' },
  logoutText: { color: Colors.error, fontFamily: INTER.extrabold, fontSize: 14 },
  footer: { marginTop: 20, color: Colors.textLight, fontFamily: INTER.regular, fontSize: TextSize.caption, textAlign: 'center' },
});