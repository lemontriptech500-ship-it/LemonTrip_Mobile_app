import { useAppLanguage } from '@/utils/intl';
import { getAppLocale } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { TextSize, FontWeight, FontFamily } from '@/constants/typography';
import { Text, TextInput } from '@/components/ui/Text';
import { Ui } from '@/constants/theme';
import { Colors } from '@/constants/colors';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useAuth } from '@/utils/authStore';
import { getCheckoutDetails } from '@/utils/checkoutStore';
import { clearCart, useCart } from '@/utils/cartStore';
import { useBookingPayment } from '@/utils/useBookingPayment';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { AppScreen as SafeAreaView } from '@/components/AppScreen';

const steps = ['Search', 'Select', 'Passenger', 'Payment', 'Confirmation'];
const supportedGatewayMethods = ['Razorpay (test mode)'];

function parseAmount(value: string) {
  const match = value.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : 0;
}

function formatAmount(value: number) {
  return `₹${Math.round(value).toLocaleString(getAppLocale())}`;
}

export default function PaymentScreen() {
  useAppLanguage();
  const cart = useCart();
  const user = useAuth();
  const { width } = useWindowDimensions();
  const desktop = width >= 900;
  const [coupon, setCoupon] = useState('');
  const [couponMessage, setCouponMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const payment = useBookingPayment();
  const baseFare = useMemo(() => cart.reduce((sum, item) => sum + parseAmount(item.price), 0), [cart]);
  const total = baseFare;
  const traveller = getCheckoutDetails()?.name || user?.name || 'Add traveller details at checkout';

  const handlePay = () => {
    if (payment.processing) return;
    setErrorMessage('');
    const details = getCheckoutDetails();
    const email = details?.email || user?.email;
    if (!email) {
      setErrorMessage('Add your contact details before paying.');
      return;
    }
    const itemSummary = cart.map(item => `${item.serviceName}: ${item.itemName}`).join(' · ').slice(0, 300);
    void payment.pay({
      service: 'cart',
      amount: total,
      currency: 'INR',
      itemName: itemSummary || 'Travel cart booking',
      tripDate: cart.find(item => item.tripDate)?.tripDate,
    }, { email, contact: details?.phone || user?.phone || '' }, () => {
      clearCart();
      router.replace('/(tabs)/bookings' as never);
    });
  };

  const handleApplyCoupon = () => {
    setCouponMessage(coupon.trim() ? 'Coupon validation is handled by the payment provider.' : 'Enter a coupon code first.');
  };

  const handleRetry = () => {
    setErrorMessage('');
    handlePay();
  };

  if (!cart.length) {
    return <SafeAreaView headerTone="light" lato style={styles.safeArea}><View style={styles.emptyState}><Ionicons name="card-outline" size={28} color="#000000" /><Text style={styles.emptyTitle}>No payment to complete</Text><Text style={styles.emptyText}>Add a journey before continuing to payment.</Text><TouchableOpacity onPress={() => router.replace('/(tabs)/explore')} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Explore journeys</Text></TouchableOpacity></View></SafeAreaView>;
  }

  return <SafeAreaView headerTone="light" lato style={styles.safeArea} edges={['top']}><ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.page}><View style={styles.content}><ScreenHeader title="Secure payment" subtitle="Review your trip and complete checkout with confidence." eyebrow="CHECKOUT / PAYMENT" onBack={() => router.canGoBack() ? router.back() : router.replace('/cart')} /><Progress /><View style={[styles.layout, desktop && styles.layoutDesktop]}><View style={styles.mainColumn}><View style={styles.panel}><View style={styles.panelHeading}><View><Text style={styles.eyebrow}>PAYMENT OPTIONS</Text><Text style={styles.panelTitle}>Choose how to pay</Text></View><Ionicons name="card-outline" size={21} color="#000000" /></View>{supportedGatewayMethods.length ? supportedGatewayMethods.map((method) => <View key={method} style={styles.methodRow}><Ionicons name="checkmark-circle-outline" size={18} color={Colors.secondary} /><Text style={styles.methodText}>{method}</Text></View>) : <View style={styles.gatewayNotice}><Ionicons name="information-circle-outline" size={20} color="#000000" /><View style={styles.gatewayCopy}><Text style={styles.gatewayTitle}>Payment methods unavailable</Text><Text style={styles.gatewayText}>Razorpay payment methods will appear here once the configured gateway is available.</Text></View></View>}</View><View style={styles.panel}><View style={styles.panelHeading}><View><Text style={styles.eyebrow}>COUPON</Text><Text style={styles.panelTitle}>Have a coupon?</Text></View><Ionicons name="pricetag-outline" size={21} color="#000000" /></View><View style={styles.couponRow}><TextInput value={coupon} onChangeText={(value) => { setCoupon(value); setCouponMessage(''); }} placeholder="Enter coupon code" placeholderTextColor={Colors.textLight} style={styles.couponInput} autoCapitalize="characters" /><TouchableOpacity onPress={handleApplyCoupon} style={styles.applyButton}><Text style={styles.applyText}>Apply</Text></TouchableOpacity></View>{couponMessage ? <Text style={styles.couponMessage}>{couponMessage}</Text> : null}</View><View style={styles.trustPanel}><TrustItem icon="lock-closed-outline" title="Secure payment" text="Protected checkout with your payment provider." /><TrustItem icon="shield-checkmark-outline" title="Encrypted transaction" text="Payment details are handled securely." /><TrustItem icon="mail-outline" title="Booking confirmation" text="Your confirmation is sent after successful payment." /></View></View><View style={[styles.sideColumn, !desktop && { width: '100%' }]}> <OrderSummary cart={cart} traveller={traveller} baseFare={baseFare} total={total} /><PaymentAction processing={payment.processing} needsVerification={payment.needsVerification} errorMessage={errorMessage || payment.error} total={total} onPay={handlePay} onRetry={handleRetry} /></View></View></View></ScrollView>{!desktop ? <View style={styles.mobileBar}><View><Text style={styles.totalCaption}>TOTAL</Text><Text style={styles.mobileTotal}>{formatAmount(total)}</Text></View><View style={styles.mobileButton}><PaymentAction processing={payment.processing} needsVerification={payment.needsVerification} errorMessage={errorMessage || payment.error} total={total} onPay={handlePay} onRetry={handleRetry} compact /></View></View> : null}</SafeAreaView>;
}

function Progress() { return <View style={styles.progress}>{steps.map((step, index) => <View key={step} style={styles.progressItem}><View style={[styles.progressDot, index <= 3 && styles.progressDotActive]}><Text style={[styles.progressNumber, index <= 3 && styles.progressNumberActive]}>{index + 1}</Text></View><Text style={[styles.progressLabel, index === 3 && styles.progressLabelActive]}>{step}</Text>{index < steps.length - 1 ? <View style={[styles.progressLine, index < 3 && styles.progressLineActive]} /> : null}</View>)}</View>; }

function TrustItem({ icon, title, text }: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string }) { return <View style={styles.trustItem}><View style={styles.trustIcon}><Ionicons name={icon} size={17} color={Colors.primary} /></View><View style={styles.trustCopy}><Text style={styles.trustTitle}>{title}</Text><Text style={styles.trustText}>{text}</Text></View></View>; }

function OrderSummary({ cart, traveller, baseFare, total }: { cart: ReturnType<typeof useCart>; traveller: string; baseFare: number; total: number }) { return <View style={styles.summary}><View style={styles.summaryHeading}><View><Text style={styles.eyebrow}>YOUR TRIP</Text><Text style={styles.summaryTitle}>Order summary</Text></View><Ionicons name="receipt-outline" size={21} color={Colors.primary} /></View>{cart.map((item) => <View key={item.id} style={styles.tripRow}><View style={styles.tripIcon}><Ionicons name={item.serviceName.toLowerCase().includes('flight') ? 'airplane-outline' : 'ticket-outline'} size={17} color={Colors.primary} /></View><View style={styles.tripCopy}><Text style={styles.tripService}>{item.serviceName}</Text><Text style={styles.tripName} numberOfLines={3}>{item.itemName}</Text></View><Text style={styles.tripPrice}>{item.price}</Text></View>)}<View style={styles.summaryDetail}><Text style={styles.detailLabel}>Traveller</Text><Text style={styles.detailValue} numberOfLines={1}>{traveller}</Text></View><PriceRow label="Base fare" value={formatAmount(baseFare)} /><PriceRow label="Taxes" value="Included" /><PriceRow label="Convenience fee" value="Included" /><PriceRow label="Discount" value="₹0" /><View style={styles.totalRow}><Text style={styles.totalLabel}>Total</Text><Text style={styles.totalValue}>{formatAmount(total)}</Text></View></View>; }

function PriceRow({ label, value }: { label: string; value: string }) { return <View style={styles.priceRow}><Text style={styles.detailLabel}>{label}</Text><Text style={styles.detailValue}>{value}</Text></View>; }

function PaymentAction({ processing, needsVerification, errorMessage, total, onPay, onRetry, compact = false }: { processing: boolean; needsVerification: boolean; errorMessage: string; total: number; onPay: () => void; onRetry: () => void; compact?: boolean }) { return <View style={compact ? styles.compactAction : styles.action}><TouchableOpacity disabled={processing || total <= 0} onPress={onPay} style={[styles.payButton, (processing || total <= 0) && styles.payButtonDisabled]}>{processing ? <Text style={styles.payText}>Connecting securely...</Text> : <><Text style={styles.payText}>{needsVerification ? 'Retry verification' : `Pay ${formatAmount(total)}`}</Text><Ionicons name="arrow-forward" size={16} color={Colors.primaryDark} /></>}</TouchableOpacity>{errorMessage ? <View style={styles.failure}><Ionicons name="alert-circle-outline" size={17} color={Colors.error} /><Text style={styles.failureText}>{errorMessage}</Text>{needsVerification ? <TouchableOpacity onPress={onRetry}><Text style={styles.retryText}>Retry</Text></TouchableOpacity> : null}</View> : null}</View>; }

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.white }, scroll: { flex: 1, backgroundColor: Colors.white }, page: { paddingBottom: 32 }, content: { width: '100%', maxWidth: 1160, alignSelf: 'center' }, progress: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 5 }, progressItem: { flex: 1, alignItems: 'center', position: 'relative' }, progressDot: { width: 27, height: 27, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.borderStrong }, progressDotActive: { backgroundColor: Colors.primary }, progressNumber: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.micro, fontWeight: FontWeight.extraBold }, progressNumberActive: { color: Colors.white }, progressLabel: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.micro, marginTop: 5 }, progressLabelActive: { color: Colors.primary, fontWeight: FontWeight.extraBold }, progressLine: { position: 'absolute', top: 13, left: '60%', right: '-40%', height: 1, backgroundColor: Colors.border }, progressLineActive: { backgroundColor: Colors.primary }, layout: { gap: 14, paddingHorizontal: Ui.space.page }, layoutDesktop: { flexDirection: 'row', alignItems: 'flex-start' }, mainColumn: { flex: 1, minWidth: 0, gap: 14 }, sideColumn: { width: 330, gap: 12 }, panel: { ...Ui.card, padding: Ui.space.card, borderWidth: 1, borderColor: Colors.border, borderRadius: Ui.radius.card, backgroundColor: Colors.white }, panelHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: Colors.border }, eyebrow: { color: Colors.secondary, fontFamily: FontFamily.sans, fontSize: TextSize.micro, fontWeight: FontWeight.extraBold, letterSpacing: 1.1 }, panelTitle: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, fontWeight: FontWeight.extraBold, marginTop: 4 }, methodRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.border }, methodText: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.extraBold }, gatewayNotice: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginTop: 14, padding: 13, borderWidth: 1, borderColor: Colors.borderStrong, borderRadius: 12, backgroundColor: Colors.white }, gatewayCopy: { flex: 1 }, gatewayTitle: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, fontWeight: FontWeight.extraBold }, gatewayText: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.body, lineHeight: 19, marginTop: 3 }, couponRow: { flexDirection: 'row', gap: 8, marginTop: 14 }, couponInput: { flex: 1, minHeight: Ui.field.minHeight, paddingHorizontal: 11, borderWidth: 1, borderColor: Colors.borderStrong, borderRadius: Ui.radius.control, backgroundColor: Colors.white, color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.body }, applyButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 15, borderRadius: Ui.radius.control, backgroundColor: Colors.primary }, applyText: { color: Colors.white, fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.extraBold }, couponMessage: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.body, lineHeight: 19, marginTop: 7 }, trustPanel: { padding: 15, borderWidth: 1, borderColor: Colors.borderStrong, borderRadius: 15, backgroundColor: Colors.white }, trustItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, paddingVertical: 8 }, trustIcon: { width: 31, height: 31, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: Colors.white }, trustCopy: { flex: 1 }, trustTitle: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, fontWeight: FontWeight.extraBold }, trustText: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.body, lineHeight: 19, marginTop: 2 }, summary: { padding: 17, borderWidth: 1, borderColor: Colors.border, borderRadius: 17, backgroundColor: Colors.white }, summaryHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 13, borderBottomWidth: 1, borderBottomColor: Colors.border }, summaryTitle: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, fontWeight: FontWeight.extraBold, marginTop: 4 }, tripRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border }, tripIcon: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 9, borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: Colors.white }, tripCopy: { flex: 1, minWidth: 0 }, tripService: { color: Colors.secondary, fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.extraBold }, tripName: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, lineHeight: 24, fontWeight: FontWeight.extraBold, marginTop: 2 }, tripPrice: { color: Colors.primary, fontFamily: FontFamily.sans, fontSize: TextSize.title, fontWeight: FontWeight.extraBold }, summaryDetail: { paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: Colors.border }, priceRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingTop: 9 }, detailLabel: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.micro }, detailValue: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.caption, fontWeight: FontWeight.extraBold, maxWidth: '58%', textAlign: 'right' }, totalRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: Colors.border }, totalLabel: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.micro, fontWeight: FontWeight.extraBold }, totalValue: { color: Colors.primaryDark, fontFamily: FontFamily.sans, fontSize: TextSize.heading, fontWeight: FontWeight.extraBold }, action: { gap: 8 }, compactAction: { flex: 1 }, payButton: { minHeight: Ui.button.minHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: Ui.radius.button, backgroundColor: Colors.accent }, payButtonDisabled: { backgroundColor: Colors.border }, payText: { color: Colors.primaryDark, fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.extraBold }, failure: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, padding: 10, borderRadius: 11, backgroundColor: Colors.errorSoft }, failureText: { flex: 1, color: Colors.error, fontFamily: FontFamily.sans, fontSize: TextSize.body, lineHeight: 19 }, retryText: { color: Colors.primary, fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.extraBold }, cancelledText: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.body }, mobileBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.white }, mobileButton: { flex: 1, maxWidth: 240 }, totalCaption: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.caption, fontWeight: FontWeight.extraBold, letterSpacing: 0.9 }, mobileTotal: { color: Colors.primaryDark, fontFamily: FontFamily.sans, fontSize: TextSize.title, fontWeight: FontWeight.extraBold, marginTop: 2 }, emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30, backgroundColor: Colors.white }, emptyTitle: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.title, fontWeight: FontWeight.extraBold, marginTop: 13 }, emptyText: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.body, textAlign: 'center', marginTop: 5 }, primaryButton: { minHeight: Ui.button.minHeight, justifyContent: 'center', marginTop: 15, paddingHorizontal: 15, borderRadius: Ui.radius.button, backgroundColor: Colors.accent }, primaryButtonText: { color: Colors.primaryDark, fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.extraBold },
});
