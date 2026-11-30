import { useAppLanguage } from '@/utils/intl';
import { getAppLocale } from '@/utils/intl';
import { Alert } from '@/components/ui/Alert';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { AppScreen } from '@/components/AppScreen';
import { Colors } from '@/constants/colors';
import { supportContact } from '@/constants/navigation';
import { useAuth } from '@/utils/authStore';
import { loadWallet, type WalletData } from '@/utils/featureApi';
import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, ImageBackground, Linking, ScrollView, StyleSheet, View } from 'react-native';

// Inter (static weights, loaded in app/_layout.tsx).
const INTER = { regular: 'Inter-Regular', medium: 'Inter-Medium', semibold: 'Inter-SemiBold', bold: 'Inter-Bold', extrabold: 'Inter-ExtraBold' } as const;
const BRAND = '#103D30';
// Wallet uses the same slightly smaller type scale as Explore.
const TextSize = { micro: 10, caption: 11, body: 13, bodyLarge: 14, title: 16, heading: 18, displaySmall: 20, display: 24 } as const;
// Banner artwork lives in assets/images (file name as saved in the project).
const WALLET_HERO = require('../../assets/images/Green Wallet and Travel Finance Icons.png');
const WALLET_BANNER = require('../../assets/images/Green Wallet, Golden Rupee, Rising Flight.png');

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const paymentLinks: { title: string; icon: IconName; route: string }[] = [
  { title: 'Transactions', icon: 'document-text-outline', route: '/wallet/transactions' },
  { title: 'Payment Methods', icon: 'card-outline', route: '/wallet/payment-methods' },
  { title: 'Coupons & Promo Codes', icon: 'pricetag-outline', route: '/wallet/coupons' },
  { title: 'Payment Status', icon: 'checkmark-circle-outline', route: '/wallet/payment-status' },
  { title: 'View Offers', icon: 'gift-outline', route: '/offers' },
  { title: 'Open Website Wallet', icon: 'globe-outline', route: 'web' },
  { title: 'Wallet Support', icon: 'headset-outline', route: '/contact' },
];

export default function WalletScreen() {
  useAppLanguage();
  const user = useAuth(); const [wallet, setWallet] = useState<{ actor: string; data: WalletData } | null>(null); const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => { let active = true; if (!user || !process.env.EXPO_PUBLIC_WALLET_API_URL) return; void Promise.resolve().then(() => { if (active) setLoading(true); return loadWallet(); }).then(data => { if (active) setWallet({ actor: user.id, data }); }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Wallet unavailable.'); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [user]);
  const openWebsite = async () => { try { await Linking.openURL(`${supportContact.website}/wallet`); } catch { Alert.alert('LemonTrip wallet', `Open ${supportContact.website}/wallet in your browser.`); } };
  const verified = user && wallet?.actor === user.id ? wallet.data : null;
  const go = (path: string) => router.push(path as Href);
  const goBack = () => { if (router.canGoBack()) router.back(); else router.replace('/(tabs)/home' as Href); };
  const DEMO_BALANCE = 2500; // TODO: remove when live balance is ready
  const amount = verified ? new Intl.NumberFormat(getAppLocale(), { style: 'currency', currency: verified.currency }).format(verified.balance) : '\u20B9' + DEMO_BALANCE.toLocaleString('en-IN');

  return (
    <AppScreen edges={['top']} headerTone="light">
      <View style={s.root}>
        <View pointerEvents="none" style={s.skyline}><Image source={WALLET_HERO} resizeMode="contain" style={s.skylineImg} /></View>
      <View style={s.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={goBack} style={s.backButton} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={22} color={BRAND} />
        </TouchableOpacity>
        <Text accessibilityRole="header" style={s.headerTitle}>My Wallet</Text>
        <View style={s.backButton} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 170 }}>
        <View style={s.content}>
          {/* Wallet banner hidden (commented, not deleted)
          <View style={s.bannerWrap}>
            <ImageBackground source={WALLET_BANNER} style={s.banner} imageStyle={s.bannerImage} resizeMode="cover">
              <View style={s.bannerCopy}>
                <Text style={s.eyebrow}>LEMONTRIP WALLET</Text>
                <Text style={s.bannerTitle} numberOfLines={1} adjustsFontSizeToFit>Your travel wallet</Text>
                <Text style={s.bannerText}>Balance, payments, and a little extra for your next trip.</Text>
              </View>
            </ImageBackground>
          </View>
          */}

          <View style={s.balance}>
            <View style={s.balanceHead}>
              <View style={s.flex}>
                <View style={s.labelRow}>
                  <Text style={s.label}>AVAILABLE BALANCE</Text>
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'} onPress={() => setHidden((v) => !v)} hitSlop={8}>
                    <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={16} color={BRAND} />
                  </TouchableOpacity>
                </View>
                {loading ? <ActivityIndicator color={BRAND} style={{ alignSelf: 'flex-start', marginTop: 12 }} /> : <Text style={s.amount} numberOfLines={1}>{hidden ? '\u2022\u2022\u2022\u2022\u2022\u2022' : amount}</Text>}
              </View>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Add money" onPress={() => (user ? go('/wallet/add-money') : router.push('/login'))} style={s.balanceIcon} activeOpacity={0.8}><Ionicons name="add" size={32} color={BRAND} /></TouchableOpacity>
            </View>
            <Text style={s.note}>{loading ? 'Checking your balance...' : !user ? 'Sign in to access your wallet' : verified ? 'Verified wallet balance' : 'Demo balance'}</Text>
          </View>

          

          {error ? <View accessibilityRole="alert" style={s.error}><Ionicons name="alert-circle" size={18} color={Colors.error} /><Text style={s.errorText}>{error}</Text></View> : null}

          <View style={s.card}>
            <Text style={s.cardTitle}>Manage Your Payments</Text>
            {paymentLinks.map((item, index) => (
              <TouchableOpacity key={item.title} accessibilityRole="button" accessibilityLabel={item.title} onPress={() => (item.route === 'web' ? void openWebsite() : go(item.route))} activeOpacity={0.75} style={[s.row, index < paymentLinks.length - 1 && s.divider]}>
                <View style={s.iconCircle}><Ionicons name={item.icon} size={20} color={BRAND} /></View>
                <View style={s.flex}>
                  <Text style={s.rowTitle}>{item.title}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={BRAND} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
      </View>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  hero: { width: '100%', aspectRatio: 2.3, marginBottom: 14 },
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  skyline: { position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', aspectRatio: 3.2 },
  skylineImg: { width: '100%', height: '100%' },
  content: { width: '100%', maxWidth: 760, alignSelf: 'center' },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.border },

  header: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#FFFFFF' },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20 },
  headerTitle: { fontFamily: INTER.bold, flex: 1, color: Colors.textDark, fontSize: TextSize.heading, textAlign: 'center' },
  gearButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: Colors.surfaceMuted },

  bannerWrap: { paddingHorizontal: 16, marginTop: 14, marginBottom: 14 },
  banner: { width: '100%', aspectRatio: 2.3, borderRadius: 22, overflow: 'hidden', justifyContent: 'center', backgroundColor: BRAND },
  bannerImage: { borderRadius: 22 },
  bannerCopy: { width: '62%', paddingLeft: 18 },
  eyebrow: { fontFamily: INTER.extrabold, color: Colors.accent, fontSize: TextSize.micro, letterSpacing: 1.2, marginBottom: 4 },
  bannerTitle: { fontFamily: INTER.extrabold, color: Colors.white, fontSize: TextSize.displaySmall },
  bannerText: { fontFamily: INTER.regular, color: Colors.white, fontSize: TextSize.body, lineHeight: 18, marginTop: 4 },

  balance: { marginHorizontal: 16, marginTop: 16, marginBottom: 22, padding: 18, borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#7FB59F' },
  balanceHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontFamily: INTER.bold, color: BRAND, fontSize: TextSize.micro, letterSpacing: 2 },
  amount: { fontFamily: INTER.extrabold, color: BRAND, fontSize: TextSize.display, marginTop: 6 },
  balanceIcon: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: '#E8F2EE' },
  note: { fontFamily: INTER.regular, color: Colors.textLight, fontSize: TextSize.body, marginTop: 6 },
  addButton: { minHeight: 52, marginTop: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 56, borderRadius: 999, backgroundColor: BRAND },
  addText: { fontFamily: INTER.bold, color: Colors.white, fontSize: TextSize.bodyLarge, textAlign: 'center' },
  addArrow: { position: 'absolute', right: 5, top: 5, bottom: 5, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 999, backgroundColor: Colors.white },

  error: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginBottom: 14, padding: 12, borderRadius: 14, backgroundColor: Colors.errorSoft },
  errorText: { flex: 1, fontFamily: INTER.medium, fontSize: TextSize.caption, lineHeight: 17, color: Colors.error },

  card: { marginHorizontal: 16, marginBottom: 14, padding: 18, borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.border },
  cardTitle: { fontFamily: INTER.extrabold, color: BRAND, fontSize: TextSize.title, marginBottom: 8 },
  row: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  iconCircle: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: 'transparent' },
  rowTitle: { fontFamily: INTER.bold, color: Colors.textDark, fontSize: TextSize.bodyLarge },
  rowDetail: { fontFamily: INTER.regular, color: Colors.textLight, fontSize: TextSize.caption, lineHeight: 17, marginTop: 2 },
  body: { fontFamily: INTER.regular, color: Colors.textLight, fontSize: TextSize.caption, lineHeight: 18 },

  promo: { marginHorizontal: 16, marginBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 18, borderRadius: 22, backgroundColor: Colors.successSoft, overflow: 'hidden' },
  promoCopy: { flex: 1, minWidth: 0 },
  promoTitle: { fontFamily: INTER.extrabold, color: BRAND, fontSize: TextSize.bodyLarge },
  promoText: { fontFamily: INTER.regular, color: Colors.textDark, fontSize: TextSize.caption, lineHeight: 17, marginTop: 4 },
  promoButton: { alignSelf: 'flex-start', minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, paddingHorizontal: 18, borderRadius: 999, backgroundColor: Colors.white },
  promoButtonText: { fontFamily: INTER.bold, color: BRAND, fontSize: TextSize.caption },
  promoArtBox: { width: 124, height: 100, borderRadius: 18, overflow: 'hidden' },
  promoArt: { position: 'absolute', right: 0, top: 0, width: 300, height: 100 },

  outlineButton: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start', marginTop: 12, paddingHorizontal: 18, borderRadius: 999, borderWidth: 1, borderColor: Colors.secondary, backgroundColor: Colors.surface },
  outlineText: { fontFamily: INTER.bold, color: BRAND, fontSize: TextSize.caption },

  support: { marginHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.border },
});

