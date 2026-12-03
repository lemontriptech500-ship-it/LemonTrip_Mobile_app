/**
 * Bus flow UI kit. The search page still uses the shared train-style primitives (re-exported below);
 * the booking steps (seats → done) use the same light layout as the flight flow.
 */
import { TouchableOpacity } from '@/components/ui/Pressable';
import { Text, TextInput } from '@/components/ui/Text';
import { TextSize } from '@/constants/typography';
import { Colors } from '@/constants/colors';
import { Ui } from '@/constants/theme';
import { BRAND, INTER, FlightGallery, FlightProgressBar, FlightShell, FlightTag } from '@/components/flights/FlightFlowUi';
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View, type ImageSourcePropType, type TextInputProps } from 'react-native';

export {
  Card, Chip, EmptyState, Field, FlowScreen, FooterBar, Notice, Pill, PrimaryButton, Row, SectionTitle,
  goBackOr, goTo, replaceTo,
} from '@/components/trains/TrainUi';
export { BRAND, INTER };
export { FlightTag as BusTag };
const GREEN = '#103D30';

export const BUS_ROUTES = {
  results: '/(tabs)/explore/buses',
  details: '/(tabs)/explore/bus-details',
  passengers: '/(tabs)/explore/bus-passengers',
  review: '/(tabs)/explore/bus-review',
  payment: '/(tabs)/explore/bus-payment',
  confirmation: '/(tabs)/explore/bus-confirmation',
} as const;

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export const BUS_DONE_BANNER: ImageSourcePropType = require('../../../assets/images/Celebratory Green Payment Confirmation Banner.png');

const BUS_STEPS = ['Seats', 'Passengers', 'Review', 'Payment', 'Done'] as const;

export function BusShell({ children, footer, onBack }: { children: ReactNode; footer?: ReactNode; onBack: () => void }) {
  return <FlightShell title="Buses" onBack={onBack} footer={footer}>{children}</FlightShell>;
}
/** Auto-sliding bus photos (exterior, interior, seats, sleeper). Used on the first bus step only. Swap the ids/labels for your own photos any time. */
const busPhoto = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=85`;
export const BUS_GALLERY = [
  { label: 'Exterior', uri: busPhoto('photo-1544620347-c4fd4a3d5957') },
  { label: 'Coach interior', uri: busPhoto('photo-1570125909232-eb263c188f7e') },
  { label: 'Seats', uri: busPhoto('photo-1464219789935-c2d9d9aba644') },
  { label: 'On the road', uri: busPhoto('photo-1557223562-6c77ef16210f') },
  { label: 'Bus stand', uri: busPhoto('photo-1494515843206-f3117d3f51b7') },
];
export function BusGallery() {
  return <FlightGallery images={BUS_GALLERY} fallbackIcon="bus" />;
}
/** @deprecated The photo banner was removed. Kept as a no-op so any screen still importing it keeps working. */
export function BusBanner(_props: { title?: string; text?: string; overlap?: boolean }) {
  return null;
}
export function BusSteps({ current }: { current: 0 | 1 | 2 | 3 | 4; overlap?: boolean }) {
  return <FlightProgressBar steps={BUS_STEPS} current={current} />;
}
export function BusHeading({ eyebrow, title, right }: { eyebrow: string; title: string; right?: ReactNode }) {
  return (
    <View style={s.heading}>
      <View style={{ flex: 1, minWidth: 0 }}><Text style={s.headEyebrow}>{eyebrow}</Text><Text style={s.headTitle}>{title}</Text></View>
      {right}
    </View>
  );
}
/** Kept for screens that still import the old name. */
export const BusProgress = BusSteps;

export function BusCardBox({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function BusFooter({ caption, amount, label, icon, onPress, disabled, loading }: { caption: string; amount: string; label: string; icon: IconName; onPress: () => void; disabled?: boolean; loading?: boolean }) {
  return (
    <View style={s.footer}>
      <View style={s.footerPrice}>
        <Text style={s.footerCaption} numberOfLines={1}>{caption}</Text>
        <Text style={s.footerAmount} numberOfLines={1}>{amount}</Text>
      </View>
      <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: !!disabled || !!loading }} disabled={disabled || loading} onPress={onPress} activeOpacity={0.85} style={[s.continue, (disabled || loading) && { opacity: 0.6 }]}>
        <Text style={s.continueText} numberOfLines={1}>{label}</Text>
        {loading ? <ActivityIndicator color={Colors.white} /> : <Ionicons name={icon} size={20} color={Colors.white} />}
      </TouchableOpacity>
    </View>
  );
}

export function BusInput({ label, icon, error, ...input }: TextInputProps & { label: string; icon?: IconName; error?: string }) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <View style={[s.input, !!error && s.inputError]}>
        {icon ? <Ionicons name={icon} size={20} color={Colors.textLight} /> : null}
        <TextInput {...input} placeholderTextColor={Colors.textLight} style={s.inputText} accessibilityLabel={label} />
      </View>
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

export function BusRow({ label, value, bold, good }: { label: string; value: string; bold?: boolean; good?: boolean }) {
  return (
    <View style={s.row}>
      <Text style={[s.rowLabel, bold && s.rowBold]} numberOfLines={2}>{label}</Text>
      <Text style={[s.rowValue, bold && s.rowBold, good && { color: Colors.secondary }]}>{value}</Text>
    </View>
  );
}

export function BusNotice({ icon = 'information-circle-outline', title, children, tone = 'info' }: { icon?: IconName; title?: string; children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <View style={[s.notice, tone === 'warn' && s.noticeWarn]}>
      <Ionicons name={icon} size={22} color={Colors.textLight} />
      <View style={{ flex: 1, minWidth: 0 }}>
        {title ? <Text style={s.noticeTitle}>{title}</Text> : null}
        <Text style={s.noticeText}>{children}</Text>
      </View>
    </View>
  );
}

export const busStyles = StyleSheet.create({
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 8 },
});

const s = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  headEyebrow: { fontFamily: INTER.extrabold, fontSize: 11, letterSpacing: 1.2, color: GREEN },
  headTitle: { fontFamily: INTER.extrabold, fontSize: 16, color: Colors.textDark, marginTop: 2 },
  card: { ...Ui.card, marginHorizontal: 10, marginBottom: 12, padding: 14, borderRadius: 22 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, width: '100%', maxWidth: 760, alignSelf: 'center' },
  footerPrice: { flex: 1, minWidth: 0 },
  footerCaption: { fontFamily: INTER.medium, color: BRAND, fontSize: TextSize.caption },
  footerAmount: { fontFamily: INTER.extrabold, color: BRAND, fontSize: TextSize.heading, marginTop: 1 },
  continue: { minWidth: 168, maxWidth: '62%', height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 22, borderRadius: 27, backgroundColor: GREEN },
  continueText: { fontFamily: INTER.bold, color: Colors.white, fontSize: TextSize.bodyLarge, flexShrink: 1 },
  field: { marginBottom: 12 },
  label: { fontFamily: INTER.semibold, fontSize: TextSize.caption, letterSpacing: 0.6, color: Colors.secondary, marginBottom: 8 },
  input: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: 18, backgroundColor: Colors.surfaceMuted, borderWidth: 1, borderColor: 'transparent' },
  inputError: { borderColor: Colors.error, backgroundColor: Colors.errorSoft },
  inputText: { flex: 1, minWidth: 0, minHeight: 52, fontFamily: INTER.regular, fontSize: TextSize.body, color: Colors.textDark },
  error: { fontFamily: INTER.regular, fontSize: TextSize.caption, color: Colors.error, marginTop: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingVertical: 5 },
  rowLabel: { flex: 1, fontFamily: INTER.regular, fontSize: TextSize.body, color: Colors.textLight },
  rowValue: { fontFamily: INTER.bold, fontSize: TextSize.body, color: BRAND, textAlign: 'right' },
  rowBold: { fontFamily: INTER.extrabold, fontSize: TextSize.bodyLarge, color: BRAND },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginHorizontal: 10, marginBottom: 12, padding: 14, borderRadius: 18, backgroundColor: '#E8F2EE' },
  noticeWarn: { backgroundColor: '#E8F2EE' },
  noticeTitle: { fontFamily: INTER.bold, color: BRAND, fontSize: TextSize.body },
  noticeText: { fontFamily: INTER.regular, color: Colors.textLight, fontSize: TextSize.caption, lineHeight: 18, marginTop: 2 },
});