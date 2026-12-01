import { Lato_400Regular, Lato_700Bold, Lato_900Black, useFonts } from '@expo-google-fonts/lato';
import { useAppLanguage } from '@/utils/intl';
import { getAppLocale } from '@/utils/intl';
import { Action, Copy, Empty, FeatureScreen, Field, Panel, Row } from '@/components/FeatureScreen';
import { useAuth } from '@/utils/authStore';
import { createTopupOrder, featureRequest, validateCoupon, verifyTopupPayment } from '@/utils/featureApi';
import { APP_API_URL } from '@/utils/apiConfig';
import { openRazorpayCheckout } from '@/utils/razorpayCheckout';
import { RazorpayCheckoutHost } from '@/components/RazorpayCheckoutHost';
import { BrandedPage, BRAND, INTER } from '@/components/account/BrandedPage';
import { AppScreen } from '@/components/AppScreen';
import { Text, TextInput } from '@/components/ui/Text';
import { TouchableOpacity } from '@/components/ui/Pressable';

import { Colors } from '@/constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image, ScrollView, StyleSheet, View } from 'react-native';

// Wallet pages use the same slightly smaller type scale as Explore.
const TextSize = { micro: 10, caption: 11, body: 13, bodyLarge: 14, title: 16, heading: 18, displaySmall: 20, display: 24 } as const;
// Banner artwork lives in assets/images (file name as saved in the project).
const PAYMENT_BANNER = require('../../../assets/images/Secure Travel Payment Illustration.png');
const WALLET_BANNER = require('../../../assets/images/Green Wallet, Golden Rupee, Rising Flight.png');
type IconName = React.ComponentProps<typeof Ionicons>['name'];

function PromoBanner({ title, text }: { title: string; text: string }) {
  return (
    <View style={pm.promo}>
      <View style={pm.flex}>
        <Text style={pm.promoTitle}>{title}</Text>
        <Text style={pm.promoText}>{text}</Text>
      </View>
      <View style={pm.promoArtBox}><Image source={PAYMENT_BANNER} style={pm.promoArt} resizeMode="cover" /></View>
    </View>
  );
}

const OPTIONS: { title: string; icon: IconName }[] = [
  { title: 'UPI', icon: 'phone-portrait-outline' },
  { title: 'Credit / Debit Card', icon: 'card-outline' },
  { title: 'Net Banking', icon: 'business-outline' },
  { title: 'LemonTrip Wallet', icon: 'wallet-outline' },
];

function PaymentMethodsView() {
  return (
    <WalletShell title="Payment Methods">
      <View style={wl.secureCard}>
        <Ionicons name="shield-checkmark-outline" size={40} color={Colors.textDark} />
        <View style={wl.secureSep} />
        <View style={pm.flex}>
          <Text style={wl.secureTitle}>Secure and trusted payments</Text>
          <Text style={wl.secureBody}>Payment methods will become selectable when a secure payment provider is available.</Text>
        </View>
      </View>
      <View style={wl.optCard}>
        <Text style={wl.optTitle}>Options to pay</Text>
        {OPTIONS.map((item, index) => (
          <View key={item.title} style={wl.optRow}>
            <View style={wl.optIcon}><Ionicons name={item.icon} size={28} color={Colors.textDark} /></View>
            <View style={[wl.optText, index < OPTIONS.length - 1 && wl.optDivider]}>
              <Text style={wl.optName}>{item.title}</Text>
              <Ionicons name="chevron-forward" size={20} color={GREEN_UI} />
            </View>
          </View>
        ))}
      </View>
    </WalletShell>
  );
}
function AddMoneyView({ amount, onChangeAmount, note, busy, onContinue }: { amount: string; onChangeAmount: (value: string) => void; note: string; busy: boolean; onContinue: () => void }) {
  const off = busy || !amount.trim();
  const good = note.startsWith('Payment verified');
  return (
    <WalletShell title="Add Money">
      <View style={wl.couponBanner}>
        <View style={pm.flex}>
          <Text style={[wl.secureTitle, { fontFamily: LATO.bold, fontSize: 15, lineHeight: 21 }]}>Top up in a few taps</Text>
          <Text style={[wl.secureBody, { fontFamily: LATO.regular }]}>Add money to your wallet securely and book faster.</Text>
        </View>
        <View style={wl.couponArt}><Ionicons name="wallet" size={38} color={GREEN_UI} /></View>
      </View>
      <View style={wl.optCard}>
        <Text style={[wl.optTitle, { fontFamily: LATO.bold }]}>How much would you like to add?</Text>
        <Text style={[wl.secureTitle, { fontFamily: LATO.bold, fontSize: 14, marginBottom: 8 }]}>Amount (INR)</Text>
        <View style={wl.codeWrap}>
          <Text style={[wl.secureTitle, { fontFamily: LATO.bold, fontSize: 20 }]}>{'\u20B9'}</Text>
          <TextInput value={amount} onChangeText={onChangeAmount} accessibilityLabel="Amount (INR)" keyboardType="decimal-pad" placeholder="Enter amount" placeholderTextColor={Colors.textLight} style={[pm.amountInput, { fontFamily: LATO.regular }]} />
        </View>
        <Text style={[wl.secureBody, { fontFamily: LATO.regular, marginTop: 12 }]}>Wallet top-ups are processed in Razorpay test mode. Your balance changes only after payment verification.</Text>
        {note ? (
          <View accessibilityRole={good ? undefined : 'alert'} style={[pm.resultNote, good ? pm.resultGood : pm.resultBad]}>
            <Ionicons name={good ? 'checkmark-circle' : 'alert-circle'} size={18} color={good ? Colors.success : Colors.error} />
            <Text style={[pm.resultText, { fontFamily: LATO.regular }, !good && { color: Colors.error }]}>{note}</Text>
          </View>
        ) : null}
        <View style={[wl.btnRow, { marginBottom: 12 }]}>
          <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: off, busy }} disabled={off} onPress={onContinue} activeOpacity={0.85} style={[wl.pairBtn, wl.pairDark, off && { opacity: 0.6 }]}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[wl.darkBtnText, { fontFamily: LATO.bold, fontSize: 14, flexShrink: 1 }]}>{busy ? 'Creating order...' : 'Continue to pay'}</Text>
            <Ionicons name="arrow-forward" size={18} color={Colors.white} />
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" onPress={() => router.replace('/wallet')} activeOpacity={0.85} style={[wl.pairBtn, wl.pairOutline]}>
            <Text style={[wl.outlineBtnText, { fontFamily: LATO.bold }]}>Website Wallet</Text>
            <Ionicons name="arrow-forward" size={18} color={BRAND} />
          </TouchableOpacity>
        </View>
      </View>
    </WalletShell>
  );
}
function CouponsView({ code, onChangeCode, note, busy, onCheck }: { code: string; onChangeCode: (value: string) => void; note: string; busy: boolean; onCheck: () => void }) {
  const off = busy || !code.trim();
  const good = /is valid for/.test(note);
  return (
    <WalletShell title="Coupons & Promo Codes">
      <View style={wl.couponBanner}>
        <View style={pm.flex}>
          <Text style={wl.secureTitle}>Save more on every trip</Text>
          <Text style={wl.secureBody}>Apply coupons and promo codes for extra savings.</Text>
        </View>
        <View style={wl.couponArt}><Ionicons name="pricetag" size={40} color={GREEN_UI} /></View>
      </View>
      <View style={wl.optCard}>
        <Text style={wl.optTitle}>Have a promo code?</Text>
        <View style={wl.codeWrap}>
          <Ionicons name="pricetag-outline" size={24} color="#6B6B6B" />
          <TextInput value={code} onChangeText={onChangeCode} accessibilityLabel="Promo code" autoCapitalize="characters" autoCorrect={false} placeholder="Enter code" placeholderTextColor={Colors.textLight} style={pm.amountInput} />
        </View>
        <View style={wl.btnRow}>
          <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: off, busy }} disabled={off} onPress={onCheck} activeOpacity={0.85} style={[wl.pairBtn, wl.pairDark, off && { opacity: 0.6 }]}>
            <Text style={wl.darkBtnText}>{busy ? 'Checking...' : 'Check code'}</Text>
            <Ionicons name="arrow-forward" size={18} color={Colors.white} />
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" onPress={() => router.push('/offers')} activeOpacity={0.85} style={[wl.pairBtn, wl.pairOutline]}>
            <Text style={wl.outlineBtnText}>Browse offers</Text>
            <Ionicons name="arrow-forward" size={18} color={BRAND} />
          </TouchableOpacity>
        </View>
        {note ? (
          <View accessibilityRole={good ? undefined : 'alert'} style={[pm.resultNote, good ? pm.resultGood : pm.resultBad]}>
            <Ionicons name={good ? 'checkmark-circle' : 'alert-circle'} size={18} color={good ? Colors.success : Colors.error} />
            <Text style={[pm.resultText, !good && { color: Colors.error }]}>{note}</Text>
          </View>
        ) : null}
        <Text style={[wl.secureBody, { marginTop: 12, marginBottom: 12 }]}>Coupon eligibility is verified at checkout. Browse offers for the full terms.</Text>
      </View>
    </WalletShell>
  );
}
function PaymentStatusView({ reference, onChangeReference }: { reference: string; onChangeReference: (value: string) => void }) {
  return (
    <WalletShell title="Payment Status">
      <View style={wl.couponBanner}>
        <View style={pm.flex}>
          <Text style={[wl.secureTitle, { fontFamily: LATO.bold, fontSize: 14, lineHeight: 20 }]}>Know where your payment stands</Text>
          <Text style={[wl.secureBody, { fontFamily: LATO.regular }]}>Check the status of your payments anytime.</Text>
        </View>
        <View style={wl.couponArt}><Ionicons name="card" size={40} color={GREEN_UI} /></View>
      </View>
      <View style={wl.optCard}>
        <Text style={[wl.optTitle, { fontFamily: LATO.bold, fontSize: 17, marginBottom: 14 }]}>Check a payment</Text>
        <Text style={{ fontFamily: LATO.bold, fontSize: 14, color: Colors.textDark, marginBottom: 8 }}>Payment reference</Text>
        <View style={wl.codeWrap}>
          <Ionicons name="document-text-outline" size={24} color="#6B6B6B" />
          <TextInput value={reference} onChangeText={onChangeReference} accessibilityLabel="Payment reference" autoCorrect={false} placeholder="Enter reference from your payment receipt" placeholderTextColor={Colors.textLight} style={[pm.amountInput, { fontFamily: LATO.regular }]} />
        </View>
        <Text style={[wl.secureBody, { fontFamily: LATO.regular, marginTop: 12 }]}>No verified payment result is available on this device. Contact support with your reference for help.</Text>
        <TouchableOpacity accessibilityRole="button" onPress={() => router.push('/contact' as never)} activeOpacity={0.85} style={[wl.darkBtn, { marginBottom: 14 }]}>
          <Text style={wl.darkBtnText}>Contact payment support</Text>
          <Ionicons name="arrow-forward" size={20} color={Colors.white} />
        </TouchableOpacity>
      </View>
    </WalletShell>
  );
}
type TransactionItem = { id: string; description: string; amount: number; status: string; date: string };

function TransactionsView({ signedIn, items }: { signedIn: boolean; items: TransactionItem[]; error: string }) {
  return (
    <WalletShell title="Wallet Transactions">
      {items.length ? (
        <View style={pm.card}>
          <Text style={pm.cardTitle}>Recent activity</Text>
          {items.map((item, index) => (
            <View key={item.id} style={[pm.row, index < items.length - 1 && pm.divider]}>
              <View style={pm.iconCircle}><Ionicons name="receipt-outline" size={22} color={BRAND} /></View>
              <View style={pm.flex}>
                <Text style={pm.rowTitle} numberOfLines={2}>{item.description}</Text>
                <Text style={pm.rowDetail}>{`${item.status.charAt(0).toUpperCase() + item.status.slice(1)} \u00B7 ${item.date}`}</Text>
              </View>
              <Text style={pm.txAmount}>{item.amount.toLocaleString(getAppLocale())}</Text>
            </View>
          ))}
        </View>
      ) : (
        <View style={wl.centerCard}>
          <Ionicons name="headset-outline" size={54} color="#6B6B6B" />
          <Text style={wl.centerTitle}>{!signedIn ? 'Sign in to see your transactions' : 'Transactions Unavailable'}</Text>
          <TouchableOpacity accessibilityRole="button" onPress={() => router.push((!signedIn ? '/login' : '/contact') as never)} activeOpacity={0.85} style={wl.darkBtn}>
            <Text style={wl.darkBtnText}>{!signedIn ? 'Sign in' : 'Wallet Support'}</Text>
            <Ionicons name="arrow-forward" size={20} color={Colors.white} />
          </TouchableOpacity>
        </View>
      )}
    </WalletShell>
  );
}
const GREEN_UI = '#2E9E44';
const LATO = { regular: 'Lato_400Regular', medium: 'Lato_400Regular', bold: 'Lato_700Bold', extrabold: 'Lato_900Black' } as const;
const WALLET_ART = require('../../../assets/images/Green Wallet and Travel Finance Icons.png');

function WalletShell({ title, children }: { title: string; children: React.ReactNode }) {
  useFonts({ Lato_400Regular, Lato_700Bold, Lato_900Black });
  const insets = useSafeAreaInsets();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/wallet' as never));
  return (
    <AppScreen headerTone="light" edges={['top']} lato>
      <View style={wl.page}>
        <View pointerEvents="none" style={[wl.artWrap, { bottom: Math.max(insets.bottom, 48) }]}><Image source={WALLET_ART} resizeMode="cover" style={wl.art} /></View>
        <View style={wl.topBar}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={goBack} style={wl.back}><Ionicons name="arrow-back" size={26} color={GREEN_UI} /></TouchableOpacity>
          <Text accessibilityRole="header" style={wl.topTitle}>{title}</Text>
          <View style={wl.back} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={wl.scroll}>
          <View style={wl.column}>{children}</View>
        </ScrollView>
      </View>
    </AppScreen>
  );
}

const wl = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.surface },
  artWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, aspectRatio: 2164 / 727, overflow: 'hidden' },
  art: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  topBar: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, backgroundColor: Colors.surface },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  topTitle: { flex: 1, textAlign: 'center', fontFamily: LATO.bold, fontSize: 16, color: Colors.textDark },
  scroll: { flexGrow: 1, paddingBottom: 160 },
  column: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 12 },
  secureCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 18, borderWidth: 1.5, borderColor: GREEN_UI, backgroundColor: Colors.surface },
  secureSep: { width: 1, alignSelf: 'stretch', backgroundColor: Colors.border },
  secureTitle: { fontFamily: LATO.bold, fontSize: 14, color: Colors.textDark },
  secureBody: { fontFamily: LATO.regular, fontSize: 12, lineHeight: 19, color: Colors.textLight, marginTop: 3 },
  optCard: { marginTop: 16, paddingHorizontal: 18, paddingTop: 18, paddingBottom: 6, borderRadius: 22, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  optTitle: { fontFamily: LATO.bold, fontSize: 17, color: Colors.textDark, marginBottom: 6 },
  optRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  optIcon: { width: 36, alignItems: 'center' },
  optText: { flex: 1, minHeight: 62, flexDirection: 'row', alignItems: 'center' },
  optDivider: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  optName: { flex: 1, fontFamily: LATO.bold, fontSize: 14, color: Colors.textDark },
  couponBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18, borderWidth: 1.5, borderColor: GREEN_UI, backgroundColor: Colors.surface },
  couponArt: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E6F4EA' },
  codeWrap: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.background },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  pairBtn: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12, borderRadius: 24 },
  pairDark: { backgroundColor: BRAND },
  pairOutline: { borderWidth: 1.5, borderColor: BRAND, backgroundColor: Colors.surface },
  outlineBtnText: { fontFamily: LATO.bold, fontSize: 14, color: BRAND },
  centerCard: { marginTop: 80, alignItems: 'center', padding: 24, borderRadius: 22, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  centerTitle: { fontFamily: LATO.bold, fontSize: 17, color: Colors.textDark, marginTop: 18, textAlign: 'center' },
  darkBtn: { minHeight: 48, marginTop: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 28, borderRadius: 24, backgroundColor: BRAND },
  darkBtnText: { fontFamily: LATO.bold, fontSize: 15, color: Colors.white },
});

const pm = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  card: { marginHorizontal: 16, marginBottom: 14, padding: 18, borderRadius: 22, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  cardTitle: { fontFamily: INTER.extrabold, color: BRAND, fontSize: TextSize.title },
  cardSub: { fontFamily: INTER.regular, color: Colors.textLight, fontSize: TextSize.caption, lineHeight: 18, marginTop: 4, marginBottom: 8 },
  row: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  iconCircle: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: Colors.surfaceMuted },
  iconHighlight: { backgroundColor: Colors.surfaceMuted },
  rowTitle: { fontFamily: INTER.bold, color: Colors.textDark, fontSize: TextSize.body },
  rowDetail: { fontFamily: INTER.regular, color: Colors.textLight, fontSize: TextSize.caption, lineHeight: 17, marginTop: 2 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, padding: 12, borderRadius: 16, backgroundColor: Colors.surfaceMuted },
  noticeIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: Colors.white },
  noticeTitle: { fontFamily: INTER.bold, color: BRAND, fontSize: TextSize.caption, lineHeight: 17 },
  noticeBody: { fontFamily: INTER.regular, color: Colors.textLight, fontSize: TextSize.caption, lineHeight: 17, marginTop: 2 },
  promo: { marginHorizontal: 16, marginTop: 14, marginBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 18, borderRadius: 22, backgroundColor: Colors.successSoft, overflow: 'hidden' },
  promoTitle: { fontFamily: INTER.extrabold, color: BRAND, fontSize: TextSize.bodyLarge, lineHeight: 22 },
  promoText: { fontFamily: INTER.regular, color: Colors.textDark, fontSize: TextSize.caption, lineHeight: 17, marginTop: 4 },
  promoArtBox: { width: 110, height: 92, borderRadius: 18, overflow: 'hidden' },
  promoArt: { position: 'absolute', right: 0, top: 0, width: 276, height: 92 },
  txAmount: { fontFamily: INTER.extrabold, color: BRAND, fontSize: TextSize.body },
  empty: { marginHorizontal: 16, marginBottom: 14, padding: 18, borderRadius: 22, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  emptyIcon: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center', borderRadius: 36, backgroundColor: Colors.surfaceMuted },
  emptyTitle: { fontFamily: INTER.extrabold, color: BRAND, fontSize: TextSize.title, marginTop: 14 },
  emptyText: { fontFamily: INTER.regular, color: Colors.textLight, fontSize: TextSize.body, lineHeight: 20, marginTop: 6 },
  emptyButton: { minHeight: 52, marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, borderRadius: 999, backgroundColor: BRAND },
  emptyButtonText: { fontFamily: INTER.bold, color: Colors.white, fontSize: TextSize.body },
  addTitle: { fontFamily: INTER.extrabold, color: BRAND, fontSize: TextSize.title, marginBottom: 14 },
  fieldLabel: { fontFamily: INTER.bold, color: BRAND, fontSize: TextSize.caption, marginBottom: 8 },
  amountWrap: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.background },
  rupee: { fontFamily: INTER.bold, color: BRAND, fontSize: TextSize.heading },
  amountInput: { flex: 1, minWidth: 0, paddingVertical: 10, fontFamily: INTER.regular, fontSize: TextSize.bodyLarge, color: Colors.textDark },
  addNote: { fontFamily: INTER.regular, color: Colors.textLight, fontSize: TextSize.caption, lineHeight: 18, marginTop: 12 },
  resultNote: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, padding: 12, borderRadius: 14 },
  resultGood: { backgroundColor: Colors.successSoft },
  resultBad: { backgroundColor: Colors.errorSoft },
  resultText: { flex: 1, fontFamily: INTER.medium, color: Colors.textDark, fontSize: TextSize.caption, lineHeight: 17 },
  payButton: { paddingLeft: 20, paddingRight: 6 },
  arrowCircle: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: Colors.white },
  outlineButton: { minHeight: 52, marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, borderRadius: 999, borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: Colors.surface },
  outlineText: { fontFamily: INTER.bold, color: BRAND, fontSize: TextSize.body },
});

const titles: Record<string, string> = { transactions: 'Wallet transactions', 'add-money': 'Add money', 'payment-methods': 'Payment methods', coupons: 'Coupons & promo codes', 'payment-status': 'Payment status' };
export default function WalletSection() {
  useAppLanguage();
  const [topupNote, setTopupNote] = useState(''); const [topupBusy, setTopupBusy] = useState(false);
  const startTopup = async () => {
    const rupees = Number(amount);
    if (!Number.isFinite(rupees) || rupees < 100 || rupees > 100000) { setTopupNote('Enter an amount between INR 100 and INR 100,000.'); return; }
    setTopupBusy(true); setTopupNote('');
    try {
      const order = await createTopupOrder(rupees);
      const receipt = await openRazorpayCheckout({ keyId: order.keyId, orderId: order.orderId, amount: order.amount, currency: order.currency, name: 'LemonTrip', description: 'Wallet top-up', prefill: { email: user?.email || '' } });
      const result = await verifyTopupPayment(receipt);
      setTopupNote(`Payment verified. Your wallet balance is now ₹${result.balance.toLocaleString('en-IN')}. Reference: ${order.topupReference}.`);
    } catch (cause) { setTopupNote(cause instanceof Error ? cause.message : 'Top-up is unavailable right now.'); }
    finally { setTopupBusy(false); }
  };
  const [couponNote, setCouponNote] = useState(''); const [couponBusy, setCouponBusy] = useState(false);
  const checkCoupon = async (code: string) => {
    setCouponBusy(true); setCouponNote('');
    try {
      let firstError = '';
      for (const service of ['flight', 'hotel', 'bus', 'train', 'package']) {
        try { const result = await validateCoupon(code, service); setCouponNote(`Code ${result.code} is valid for ${service} bookings. The final discount is confirmed at checkout.`); return; }
        catch (cause) { if (!firstError && cause instanceof Error) firstError = cause.message; }
      }
      setCouponNote(firstError || 'This coupon could not be verified.');
    } finally { setCouponBusy(false); }
  };
  const { section } = useLocalSearchParams<{ section: string }>(); const user = useAuth(); const [actor, setActor] = useState(''); const [amount, setAmount] = useState(''); const [reference, setReference] = useState(''); const [error, setError] = useState(''); const [transactions, setTransactions] = useState<{ id: string; description: string; amount: number; status: string; date: string }[]>([]);
  useEffect(() => { let active = true; if (section !== 'transactions' || !user) return; void featureRequest<{ transactions: typeof transactions }>(APP_API_URL, '/api/wallet/transactions?page=1&limit=20').then(data => { if (!Array.isArray(data.transactions)) throw new Error('Transactions could not be verified.'); if (active) { setActor(user.id); setTransactions(data.transactions.filter(item => typeof item.id === 'string' && typeof item.description === 'string' && Number.isFinite(item.amount) && typeof item.status === 'string' && typeof item.date === 'string')); } }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Transactions unavailable.'); }); return () => { active = false; }; }, [section, user]);
  if (section === 'payment-methods') return <PaymentMethodsView />;
  if (section === 'add-money') return <><AddMoneyView amount={amount} onChangeAmount={setAmount} note={topupNote} busy={topupBusy} onContinue={() => void startTopup()} /><RazorpayCheckoutHost /></>;
  if (section === 'coupons') return <CouponsView code={reference} onChangeCode={setReference} note={couponNote} busy={couponBusy} onCheck={() => void checkCoupon(reference.trim())} />;
  if (section === 'payment-status') return <PaymentStatusView reference={reference} onChangeReference={setReference} />;
  if (section === 'transactions') return <TransactionsView signedIn={!!user} items={user && actor === user.id ? transactions : []} error={error} />;
  return <><FeatureScreen title={titles[section] ?? 'Wallet'} subtitle="Keep every payment clear and easy to follow." eyebrow="LEMONTRIP WALLET">{section === 'add-money' ? <Panel title="How much would you like to add?"><Field label="Amount (INR)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="Enter amount" /><Copy>Wallet top-ups are processed in Razorpay test mode. Your balance changes only after payment verification.</Copy>{topupNote ? <Copy>{topupNote}</Copy> : null}<Action label={topupBusy ? 'Creating order...' : 'Continue to secure payment'} disabled={topupBusy || !amount.trim()} onPress={() => void startTopup()} /><Action label="Access website wallet" secondary onPress={() => router.replace('/wallet')} /></Panel> : section === 'payment-methods' ? <Panel title="Ways to pay"><Row title="UPI" detail="Available when secure checkout is connected" icon="phone-portrait-outline" /><Row title="Credit / debit card" detail="Card details are handled by the payment provider" icon="card-outline" /><Row title="Net banking" detail="Pay securely with your bank" icon="business-outline" /><Row title="LemonTrip wallet" detail="Use a verified balance" icon="wallet-outline" /><Copy>Payment methods will become selectable when a secure payment provider is available.</Copy></Panel> : section === 'coupons' ? <><Panel title="Have a promo code?"><Field label="Promo code" value={reference} onChangeText={setReference} autoCapitalize="characters" placeholder="Enter code" /><Action label={couponBusy ? 'Checking...' : 'Check code'} disabled={couponBusy || !reference.trim()} onPress={() => void checkCoupon(reference.trim())} />{couponNote ? <Copy>{couponNote}</Copy> : null}<Copy>Coupon eligibility is verified at checkout. Browse offers for the full terms.</Copy><Action label="Browse offers" onPress={() => router.push('/offers')} /></Panel></> : section === 'payment-status' ? <Panel title="Check a payment"><Field label="Payment reference" value={reference} onChangeText={setReference} placeholder="Reference from your payment receipt" /><Copy>No verified payment result is available on this device. Contact support with your reference for help.</Copy><Action label="Contact payment support" onPress={() => router.push('/contact')} /></Panel> : transactions.length && user && actor === user.id ? transactions.map(item => <Panel key={item.id} title={item.description}><Copy>{item.status} · {item.date}</Copy><Copy>{item.amount.toLocaleString(getAppLocale())}</Copy></Panel>) : <Empty title={!user ? 'Sign in to see your transactions' : 'Transactions unavailable'} copy={error || 'Verified wallet activity will appear here when your wallet service is available.'} icon="receipt-outline" action={!user ? 'Sign in' : 'Wallet support'} route={!user ? '/login' : '/contact'} />}</FeatureScreen><RazorpayCheckoutHost /></>;
}

export function generateStaticParams() { return Object.keys(titles).map(section => ({ section })); }