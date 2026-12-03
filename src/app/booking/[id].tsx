import { useAppLanguage } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { TextSize } from '@/constants/typography';
import { Text } from '@/components/ui/Text';
import { SupportCard, SupportHeading, SupportNotice, SupportPage } from '@/components/support/SupportKit';
import { Pill } from '@/components/trains/TrainUi';
import { Colors } from '@/constants/colors';
import { SUPPORT_PHONE, SUPPORT_WHATSAPP } from '@/constants/support';
import { Ui } from '@/constants/theme';
import { formatDate, normalizeStatus, serviceIcon, shortId, statusStyles } from '@/utils/bookingFormat';
import { downloadBookingPdf } from '@/utils/bookingPdf';
import { useBookings } from '@/utils/bookingStore';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Share, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

const LATO = { regular: 'Lato-Regular', medium: 'Lato-Regular', semibold: 'Lato-Bold', bold: 'Lato-Bold', extrabold: 'Lato-Black' } as const;

/** Label / value row, same type scale as the My Trips cards. */
function InfoRow({ label, value, bold, last }: { label: string; value: string; bold?: boolean; last?: boolean }) {
  return (
    <View style={[s.infoRow, !last && s.infoDivider]}>
      <Text style={[s.infoLabel, bold && s.infoBold]}>{label}</Text>
      <Text style={[s.infoValue, bold && s.infoBold]}>{value}</Text>
    </View>
  );
}

/** Decorative barcode derived from the booking id (demo only). */
function Barcode({ value }: { value: string }) {
  const bars = (value + value + value).split('').map((ch, i) => ({
    w: 1 + ((ch.charCodeAt(0) + i) % 3),
    gap: 1 + ((ch.charCodeAt(0) * 7 + i) % 2),
  }));
  return (
    <View style={s.barcode} accessible={false}>
      {bars.map((b, i) => (
        <View key={i} style={{ width: b.w, height: 40, marginRight: b.gap, backgroundColor: Colors.primaryDark }} />
      ))}
    </View>
  );
}

export default function BookingDetailScreen() {
  useAppLanguage();
  const { id } = useLocalSearchParams<{ id: string }>();
  const bookings = useBookings();
  const booking = bookings.find((item) => String(item.id) === String(id));
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(false);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/bookings' as never);
  };

  if (!booking) {
    return (
      <SupportPage accountStyle promo={{ title: 'Booking voucher', text: 'Show this at check-in or boarding.' }} title="Booking voucher" onBack={goBack} hero={{ image: 0, topTitle: 'Booking voucher', onSettings: () => router.push('/settings' as never) }}>
        <SupportCard style={CARD}>
          <View style={s.notFound}>
            <Ionicons name="alert-circle-outline" size={36} color="#000000" />
            <Text style={s.notFoundTitle}>Booking not found</Text>
            <Text style={s.notFoundText}>We could not find this booking.</Text>
            <TouchableOpacity accessibilityRole="button" onPress={goBack} style={s.darkBtn}><Text style={s.darkBtnText}>Go back</Text></TouchableOpacity>
          </View>
        </SupportCard>
      </SupportPage>
    );
  }

  const normalized = normalizeStatus(booking.status);
  const status = statusStyles[normalized];
  const tone = normalized === 'cancelled' ? 'bad' : normalized === 'completed' ? 'neutral' : 'good';
  const bookingId = shortId(booking.id);
  const hasPhone = SUPPORT_PHONE.trim().length > 0;
  const hasWhatsapp = SUPPORT_WHATSAPP.trim().length > 0;
  const canCancel = normalized === 'upcoming';

  const summary = [
    'LemonTrip booking voucher',
    'Booking ID ' + bookingId,
    booking.itemName,
    booking.destination ? 'Destination: ' + booking.destination : '',
    (booking.tripDate ? 'Trip date: ' : 'Booked on: ') + formatDate(booking.tripDate ?? booking.bookedAt),
    'Total: ' + booking.price,
    'Status: ' + status.label,
  ]
    .filter(Boolean)
    .join('\n');

  const share = () => void Share.share({ title: 'LemonTrip booking ' + bookingId, message: summary });

  const download = async () => {
    if (downloading) return;
    setDownloading(true);
    setDownloadError(false);
    try {
      await downloadBookingPdf({
        bookingId,
        serviceName: booking.serviceName ?? '',
        itemName: booking.itemName,
        destination: booking.destination,
        dateLabel: booking.tripDate ? 'Trip date' : 'Booked on',
        dateValue: formatDate(booking.tripDate ?? booking.bookedAt),
        price: booking.price,
        statusLabel: status.label,
      });
    } catch (error) {
      console.warn('PDF download failed:', error);
      setDownloadError(true);
    } finally {
      setDownloading(false);
    }
  };

  const call = () => {
    if (hasPhone) void Linking.openURL('tel:' + SUPPORT_PHONE);
  };
  const whatsapp = () => {
    if (hasWhatsapp) void Linking.openURL('https://wa.me/' + SUPPORT_WHATSAPP.replace(/\D/g, ''));
  };
  const cancel = () => router.push({ pathname: '/booking/cancel', params: { id: String(booking.id) } } as never);

  return (
    <SupportPage accountStyle promo={{ title: 'Booking voucher', text: 'Show this at check-in or boarding.' }} title="Booking voucher" onBack={goBack} hero={{ image: 0, topTitle: 'Booking voucher', onSettings: () => router.push('/settings' as never) }}>
      <SupportCard style={CARD}>
        <View style={s.ticketTop}>
          <View style={s.ticketIcon}>
            <Ionicons name={serviceIcon(booking.serviceName)} size={22} color="#000000" />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={s.service} numberOfLines={1}>{(booking.serviceName ?? '').toUpperCase()}</Text>
            <Text style={s.itemName}>{booking.itemName}</Text>
            {booking.destination ? (
              <View style={s.destRow}>
                <Ionicons name="location-outline" size={13} color={Colors.textLight} />
                <Text style={s.destText} numberOfLines={1}>{booking.destination}</Text>
              </View>
            ) : null}
          </View>
          <Pill label={status.label} tone={tone} icon={status.icon} />
        </View>

        <View style={s.perforation}>
          <View style={s.dash} />
        </View>

        <View style={s.ticketBottom}>
          <View style={s.qrWrap}>
            <QRCode value={bookingId} size={150} color={Colors.primaryDark} backgroundColor="#FFFFFF" />
          </View>
          <Barcode value={bookingId} />
          <Text style={s.bookingIdText}>Booking ID {bookingId}</Text>
        </View>
      </SupportCard>

      <View style={s.actions}>
        <Action icon="share-social-outline" label="Share" detail="Send voucher" onPress={share} />
        <Action icon="download-outline" label={downloading ? 'Preparing...' : 'Download'} detail="Save as PDF" onPress={() => void download()} />
        <Action icon="receipt-outline" label="Transactions" detail="View payments" onPress={() => router.push('/transactions' as never)} />
      </View>

      {downloadError ? <SupportNotice neutral tone="error" icon="alert-circle-outline">Could not create the PDF. Please try again, or use the Share button.</SupportNotice> : null}

      <SupportCard style={CARD}>
        <SupportHeading eyebrow="DETAILS" title="Booking summary" lato />
        <InfoRow label="Service" value={booking.serviceName} />
        <InfoRow label="Booking ID" value={bookingId} />
        <InfoRow label={booking.tripDate ? 'Trip date' : 'Booked on'} value={formatDate(booking.tripDate ?? booking.bookedAt)} />
        {booking.tripDate ? <InfoRow label="Booked on" value={formatDate(booking.bookedAt)} /> : null}
        <InfoRow label="Status" value={status.label} />
        <InfoRow label="Total paid" value={booking.price} bold last />
      </SupportCard>

      <SupportCard style={CARD}>
        <SupportHeading eyebrow="24/7 ASSIST" title="Need help with this trip?" lato />
        <View style={s.channels}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Call support" accessibilityState={{ disabled: !hasPhone }} disabled={!hasPhone} onPress={call} style={[s.channel, !hasPhone && { opacity: 0.4 }]}>
            <Ionicons name="call-outline" size={18} color="#000000" />
            <Text style={s.channelText}>Call</Text>
            <Ionicons name="chevron-forward" size={16} color="#1E8E3E" />
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="WhatsApp support" accessibilityState={{ disabled: !hasWhatsapp }} disabled={!hasWhatsapp} onPress={whatsapp} style={[s.channel, !hasWhatsapp && { opacity: 0.4 }]}>
            <Ionicons name="logo-whatsapp" size={18} color="#000000" />
            <Text style={s.channelText}>WhatsApp</Text>
            <Ionicons name="chevron-forward" size={16} color="#1E8E3E" />
          </TouchableOpacity>
        </View>
      </SupportCard>

      {canCancel ? (
        <TouchableOpacity accessibilityRole="button" style={s.cancelButton} onPress={cancel}>
          <Ionicons name="close-circle-outline" size={18} color={Colors.error} />
          <Text style={s.cancelText}>Cancel booking</Text>
        </TouchableOpacity>
      ) : null}
    </SupportPage>
  );
}

function Action({ icon, label, detail, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; detail: string; onPress: () => void }) {
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.action}>
      <Ionicons name={icon} size={20} color="#000000" style={{ marginBottom: 8 }} />
      <Text style={s.actionLabel} numberOfLines={1}>{label}</Text>
      <Text style={s.actionDetail} numberOfLines={1}>{detail}</Text>
      <Ionicons name="chevron-forward" size={16} color="#1E8E3E" style={s.actionChevron} />
    </TouchableOpacity>
  );
}

const CARD = { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong };

const s = StyleSheet.create({
  infoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 12 },
  infoDivider: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  infoLabel: { fontFamily: LATO.regular, fontSize: TextSize.body, color: Colors.textLight },
  infoValue: { fontFamily: LATO.bold, fontSize: TextSize.body, color: Colors.textDark, flexShrink: 1, textAlign: 'right' },
  infoBold: { fontFamily: LATO.extrabold, fontSize: TextSize.bodyLarge, color: '#000000' },
  ticketTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  ticketIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.borderStrong },
  service: { fontFamily: LATO.extrabold, fontSize: TextSize.micro, letterSpacing: 0.8, color: Colors.textLight },
  itemName: { fontFamily: LATO.extrabold, fontSize: TextSize.bodyLarge, color: Colors.textDark, marginTop: 3 },
  destRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4 },
  destText: { fontFamily: LATO.regular, fontSize: TextSize.caption, color: Colors.textLight, flexShrink: 1 },
  perforation: { marginVertical: 16 },
  dash: { height: 0, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: Colors.borderStrong },
  ticketBottom: { alignItems: 'center', gap: 12 },
  qrWrap: { padding: 10, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  barcode: { flexDirection: 'row', alignItems: 'center', height: 40, overflow: 'hidden', maxWidth: '100%' },
  bookingIdText: { fontFamily: LATO.bold, fontSize: TextSize.caption, color: Colors.textLight, letterSpacing: 0.5 },
  actions: { flexDirection: 'row', gap: 10, marginHorizontal: Ui.space.page, marginBottom: 14 },
  action: { ...Ui.card, flex: 1, padding: 12, minHeight: 100, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  actionLabel: { fontFamily: LATO.bold, fontSize: TextSize.body, color: Colors.textDark },
  actionDetail: { fontFamily: LATO.regular, fontSize: TextSize.caption, color: Colors.textLight, marginTop: 2 },
  actionChevron: { position: 'absolute', right: 10, top: 14 },
  channels: { flexDirection: 'row', gap: 10 },
  channel: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: '#FFFFFF' },
  channelText: { fontFamily: LATO.extrabold, fontSize: TextSize.body, color: '#000000' },
  cancelButton: { minHeight: 52, marginHorizontal: Ui.space.page, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, borderWidth: 1.5, borderColor: Colors.error, backgroundColor: '#FFFFFF' },
  cancelText: { fontFamily: LATO.extrabold, fontSize: TextSize.bodyLarge, color: Colors.error },
  notFound: { alignItems: 'center', padding: 10 },
  notFoundTitle: { fontFamily: LATO.extrabold, fontSize: TextSize.title, color: '#000000', marginTop: 10 },
  notFoundText: { fontFamily: LATO.regular, fontSize: TextSize.body, color: Colors.textLight, marginTop: 4, marginBottom: 16 },
  darkBtn: { alignSelf: 'stretch', minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 999, backgroundColor: '#103D30' },
  darkBtnText: { fontFamily: LATO.bold, fontSize: TextSize.body, color: '#FFFFFF' },
});