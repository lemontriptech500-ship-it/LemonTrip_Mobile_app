import { useAppLanguage } from '@/utils/intl';
import { getAppLocale } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { TextSize, FontWeight, FontFamily } from '@/constants/typography';
import { Text } from '@/components/ui/Text';
import { Ui } from '@/constants/theme';
import { Colors } from '@/constants/colors';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useAccountBookings } from '@/utils/accountBookings';
import { useBookings } from '@/utils/bookingStore';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Linking, ScrollView, Share, StyleSheet, View } from 'react-native';
import { AppScreen as SafeAreaView } from '@/components/AppScreen';

function getServiceIcon(serviceName: string): keyof typeof Ionicons.glyphMap {
  const service = serviceName.toLowerCase();
  if (service.includes('flight')) return 'airplane-outline';
  if (service.includes('hotel') || service.includes('stay')) return 'bed-outline';
  if (service.includes('bus')) return 'bus-outline';
  if (service.includes('package') || service.includes('holiday')) return 'map-outline';
  return 'ticket-outline';
}

function formatDate(value?: string) {
  if (!value) return 'Date to be confirmed';
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(getAppLocale(), { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function ConfirmationScreen() {
  useAppLanguage();
  const localBookings = useBookings();
  const { bookings: accountBookings } = useAccountBookings();
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();

  const booking = localBookings.find((item) => String(item.id) === String(bookingId))
    ?? accountBookings.find((item) => String(item.id) === String(bookingId));

  if (!booking) {
    return <SafeAreaView headerTone="light" lato style={styles.safeArea} edges={['top', 'bottom']}><View style={[styles.emptyState, { backgroundColor: Colors.white }]}><View style={styles.emptyIcon}><Ionicons name="checkmark-circle-outline" size={28} color="#000000" /></View><Text style={styles.emptyTitle}>No confirmed trip yet</Text><Text style={styles.emptyText}>Complete a booking to see its confirmation here.</Text><TouchableOpacity onPress={() => router.replace('/(tabs)/explore')} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Continue exploring</Text></TouchableOpacity></View></SafeAreaView>;
  }

  const shareBooking = () => Share.share({ title: 'LemonTrip booking confirmation', message: `LemonTrip booking ${booking.id}\n${booking.itemName}\n${formatDate(booking.tripDate)}` });
  const emailConfirmation = () => Linking.openURL(`mailto:?subject=${encodeURIComponent(`LemonTrip booking ${booking.id}`)}&body=${encodeURIComponent(`Booking ID: ${booking.id}\n${booking.itemName}\nTravel date: ${formatDate(booking.tripDate)}\nAmount: ${booking.price}`)}`);

  return (
    <SafeAreaView headerTone="light" lato style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView style={{ flex: 1, backgroundColor: Colors.white }} showsVerticalScrollIndicator={false} contentContainerStyle={styles.page}>
        <View style={styles.content}>
          <ScreenHeader title="Journey details" subtitle="Everything you need for your next escape." eyebrow="YOUR LEMONTRIP JOURNEY" onBack={() => router.canGoBack() ? router.back() : router.replace('/home')}  />
          <View style={styles.successHero}>
            <View style={styles.successIcon}><Ionicons name="checkmark" size={34} color={Colors.primaryDark} /></View>
            <Text style={styles.successTitle}>{booking.status === 'confirmed' ? 'Your trip is confirmed' : 'Your trip record'}</Text>
            <Text style={styles.successText}>Your booking has been added to your LemonTrip travel record.</Text>
            <View style={styles.bookingId}><Text style={styles.bookingIdLabel}>BOOKING ID</Text><Text style={styles.bookingIdValue}>{booking.id}</Text></View>
            <View style={styles.statusPill}><Ionicons name="shield-checkmark-outline" size={14} color={Colors.secondary} /><Text style={styles.statusText}>{booking.status === 'confirmed' ? 'Booking confirmed' : booking.status ?? 'Status unavailable'}</Text></View>
          </View>
          <View style={styles.progress}>{['Search', 'Select', 'Passenger', 'Payment', 'Confirmation'].map((step, index) => <View key={step} style={styles.progressItem}><View style={styles.progressDot}><Text style={styles.progressNumber}>{index + 1}</Text></View><Text style={[styles.progressLabel, index === 4 && styles.progressLabelActive]}>{step}</Text>{index < 4 ? <View style={styles.progressLine} /> : null}</View>)}</View>
          <View style={styles.panel}>
            <View style={styles.panelHeading}><View><Text style={styles.eyebrow}>ITINERARY</Text><Text style={styles.panelTitle}>Your booking details</Text></View><View style={styles.serviceIcon}><Ionicons name={getServiceIcon(booking.serviceName)} size={20} color={Colors.primary} /></View></View>
            <Text style={styles.itemName}>{booking.itemName}</Text><Text style={styles.serviceName}>{booking.serviceName}</Text>
            <View style={styles.detailGrid}><Detail icon="calendar-outline" label="Date" value={formatDate(booking.tripDate)} /><Detail icon="time-outline" label="Time" value="As shown in itinerary" /><Detail icon="location-outline" label="Location" value={booking.destination ?? 'Not supplied'} /><Detail icon="person-outline" label="Traveller" value="See your provider-issued ticket" /></View>
            <View style={styles.amountRow}><Text style={styles.amountLabel}>Amount</Text><Text style={styles.amount}>{booking.price}</Text></View>
          </View>
          <View style={styles.actions}>
            <Action icon="download-outline" title="Ticket / voucher" onPress={() => router.push({ pathname: "/booking/[id]", params: { id: booking.id, view: "ticket" } })} />
            <Action icon="ticket-outline" title="View booking" onPress={() => router.push({ pathname: "/booking/[id]", params: { id: booking.id } })} />
            <Action icon="mail-outline" title="Email confirmation" onPress={emailConfirmation} />
            <Action icon="share-social-outline" title="Share" onPress={shareBooking} />
            <Action icon="calendar-outline" title="Add to calendar" onPress={() => Linking.openURL(`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(booking.itemName)}&dates=&details=${encodeURIComponent(`LemonTrip booking ${booking.id}`)}`)} />
          </View>
          <View style={styles.support}><Ionicons name="headset-outline" size={21} color={Colors.primary} /><View style={styles.supportCopy}><Text style={styles.eyebrow}>NEED A HAND?</Text><Text style={styles.supportTitle}>Need help with your booking?</Text><Text style={styles.supportText}>Our support team can help with itinerary questions or booking changes.</Text></View><TouchableOpacity onPress={() => router.push('/help')} style={styles.supportButton}><Text style={styles.supportButtonText}>Contact support</Text></TouchableOpacity></View>
          <TouchableOpacity onPress={() => router.replace('/(tabs)/explore')} style={styles.exploreButton}><Text style={styles.exploreButtonText}>Continue exploring</Text><Ionicons name="arrow-forward" size={16} color={Colors.primaryDark} /></TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Detail({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) { return <View style={styles.detail}><Ionicons name={icon} size={16} color={Colors.primary} /><View style={styles.detailCopy}><Text style={styles.detailLabel}>{label}</Text><Text style={styles.detailValue}>{value}</Text></View></View>; }
function Action({ icon, title, onPress }: { icon: keyof typeof Ionicons.glyphMap; title: string; onPress: () => void }) { return <TouchableOpacity accessibilityRole="button" onPress={onPress} style={styles.action}><View style={styles.actionIcon}><Ionicons name={icon} size={18} color={Colors.primary} /></View><Text style={styles.actionTitle}>{title}</Text></TouchableOpacity>; }

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background }, page: { paddingBottom: 30 }, content: { width: '100%', maxWidth: 920, alignSelf: 'center' }, topBar: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 16 }, backButton: { minHeight: 44,  width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: Ui.radius.control, backgroundColor: Colors.surface }, breadcrumb: { color: Colors.secondary, fontFamily: FontFamily.sans, fontSize: TextSize.micro, fontWeight: FontWeight.extraBold, letterSpacing: 1 }, successHero: { alignItems: 'center', marginHorizontal: Ui.space.page, padding: 22, borderRadius: 20, backgroundColor: Colors.primaryDark }, successIcon: { width: 66, height: 66, alignItems: 'center', justifyContent: 'center', borderRadius: 33, backgroundColor: Colors.accent }, successTitle: { color: Colors.white, fontFamily: FontFamily.sans, fontSize: TextSize.display, fontWeight: FontWeight.extraBold, marginTop: 13, textAlign: 'center' }, successText: { maxWidth: 380, color: Colors.onDarkMuted, fontFamily: FontFamily.sans, fontSize: TextSize.body, lineHeight: 19, marginTop: 5, textAlign: 'center' }, bookingId: { alignItems: 'center', marginTop: 17, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 11, backgroundColor: Colors.onDarkSubtle }, bookingIdLabel: { color: Colors.onDarkMuted, fontFamily: FontFamily.sans, fontSize: TextSize.micro, fontWeight: FontWeight.extraBold, letterSpacing: 1 }, bookingIdValue: { color: Colors.white, fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.extraBold, marginTop: 3 }, statusPill: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 12, paddingHorizontal: 9, paddingVertical: 6, borderRadius: Ui.radius.pill, backgroundColor: Colors.white }, statusText: { color: Colors.secondary, fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.extraBold }, progress: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, marginVertical: 18 }, progressItem: { flex: 1, alignItems: 'center', position: 'relative' }, progressDot: { width: 25, height: 25, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: Colors.primary }, progressNumber: { color: Colors.white, fontFamily: FontFamily.sans, fontSize: TextSize.micro, fontWeight: FontWeight.extraBold }, progressLabel: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.micro, marginTop: 4 }, progressLabelActive: { color: Colors.primary, fontWeight: FontWeight.extraBold }, progressLine: { position: 'absolute', top: 12, left: '61%', right: '-39%', height: 1, backgroundColor: Colors.primary }, panel: { ...Ui.card, marginHorizontal: Ui.space.page, padding: Ui.space.card, borderWidth: 1, borderColor: Colors.border, borderRadius: Ui.radius.card, backgroundColor: Colors.surface }, panelHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 13, borderBottomWidth: 1, borderBottomColor: Colors.border }, eyebrow: { color: Colors.secondary, fontFamily: FontFamily.sans, fontSize: TextSize.micro, fontWeight: FontWeight.extraBold, letterSpacing: 1.1 }, panelTitle: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, fontWeight: FontWeight.extraBold, marginTop: 4 }, serviceIcon: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: Colors.accentSoft }, itemName: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, lineHeight: 24, fontWeight: FontWeight.extraBold, marginTop: 15 }, serviceName: { color: Colors.secondary, fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, fontWeight: FontWeight.extraBold, marginTop: 4 }, detailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 17 }, detail: { width: '47%', flexDirection: 'row', alignItems: 'flex-start', gap: 7 }, detailCopy: { flex: 1, minWidth: 0 }, detailLabel: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.micro }, detailValue: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.caption, lineHeight: 18, fontWeight: FontWeight.extraBold, marginTop: 2 }, amountRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 17, paddingTop: 13, borderTopWidth: 1, borderTopColor: Colors.border }, amountLabel: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.micro, fontWeight: FontWeight.extraBold }, amount: { color: Colors.primaryDark, fontFamily: FontFamily.sans, fontSize: TextSize.title, fontWeight: FontWeight.extraBold }, actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginHorizontal: Ui.space.page, marginTop: 13 }, action: { width: '31.8%', minHeight: 74, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 8, borderWidth: 1, borderColor: Colors.border, borderRadius: 13, backgroundColor: Colors.surface }, actionIcon: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: Colors.accentSoft }, actionTitle: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, fontWeight: FontWeight.extraBold, textAlign: 'center' }, support: { flexDirection: 'row', alignItems: 'center', gap: 10, margin: 16, padding: 14, borderRadius: 15, backgroundColor: Colors.surfaceMuted }, supportCopy: { flex: 1, minWidth: 0 }, supportTitle: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, fontWeight: FontWeight.extraBold, marginTop: 3 }, supportText: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.body, lineHeight: 19, marginTop: 3 }, supportButton: { minHeight: 44,  paddingHorizontal: 10, paddingVertical: 9, borderRadius: Ui.radius.control, backgroundColor: Colors.accent }, supportButtonText: { color: Colors.primaryDark, fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.extraBold }, exploreButton: { minHeight: Ui.button.minHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: Ui.space.page, borderRadius: Ui.radius.button, backgroundColor: Colors.accent }, exploreButtonText: { color: Colors.primaryDark, fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.extraBold }, emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 }, emptyIcon: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: Colors.accentSoft }, emptyTitle: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.title, fontWeight: FontWeight.extraBold, marginTop: 13 }, emptyText: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.body, textAlign: 'center', marginTop: 5 }, primaryButton: { minHeight: Ui.button.minHeight, alignItems: 'center', justifyContent: 'center', marginTop: 15, paddingHorizontal: 15, borderRadius: Ui.radius.button, backgroundColor: Colors.accent }, primaryButtonText: { color: Colors.primaryDark, fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.extraBold },
});
