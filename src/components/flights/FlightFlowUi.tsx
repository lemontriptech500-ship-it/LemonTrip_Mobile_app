import { StepProgress } from '@/components/ui/StepProgress';
import { TextSize } from '@/constants/typography';
import { Text } from '@/components/ui/Text';
import { Pill } from '@/components/trains/TrainUi';
import { formatDuration, formatTime } from './flightFormat';
import { AirlineBadge, FlightRouteLine, TimeBlock } from './FlightParts';
import type { FlightFareOption, FlightOffer } from '@/components/flights/types';
import { Colors } from '@/constants/colors';
import { Ui } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { router, useSegments, type Href } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, View, useWindowDimensions, type ImageSourcePropType } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { HeroBox } from '@/components/packages/PackageUi';
import { AppScreen } from '@/components/AppScreen';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export { formatDuration, formatPrice, formatTime } from './flightFormat';

export const INTER = { regular: 'Lato-Regular', medium: 'Lato-Regular', semibold: 'Lato-Bold', bold: 'Lato-Bold', extrabold: 'Lato-Black' } as const;
export const BRAND = '#103D30';
// Banner artwork lives in assets/images (file name as saved in the project).
const BANNER = require('../../../assets/images/herolatestnew.png');
type IconName = React.ComponentProps<typeof Ionicons>['name'];

const STEPS = ['Select', 'Details', 'Seats', 'Review', 'Payment', 'Done'];

export const FLIGHT_ROUTES = {
  results: '/(tabs)/explore/flights',
  details: '/(tabs)/explore/flight-details',
  travellers: '/(tabs)/explore/flight-travellers',
  seats: '/(tabs)/explore/flight-seats',
  review: '/(tabs)/explore/flight-review',
  payment: '/(tabs)/explore/flight-payment',
  confirmation: '/(tabs)/explore/flight-confirmation',
} as const;

export { goBackOr, goTo, replaceTo } from '@/components/trains/TrainUi';

export function FlightShell({ children, footer, onBack, title = 'Flights' }: { children: ReactNode; footer?: ReactNode; onBack: () => void; title?: string }) {
  const insets = useSafeAreaInsets();
  // Inside the tab navigator the tab bar already covers the bottom system inset.
  const insideTabs = (useSegments() as string[]).includes('(tabs)');
  return (
    <AppScreen edges={['top']} headerTone="light" lato>
      <View style={s.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack} style={s.backButton} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={22} color="#000000" />
        </TouchableOpacity>
        <Text accessibilityRole="header" style={s.headerTitle}>{title}</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings' as Href)} style={s.gearButton} activeOpacity={0.8}>
          <Ionicons name="settings-outline" size={20} color="#000000" />
        </TouchableOpacity>
      </View>
      <View style={[s.flex, s.flexLight]}>{children}</View>
      {footer ? <View style={[s.footerWrap, { paddingBottom: insideTabs ? 0 : Math.max(insets.bottom, 12) }]}>{footer}</View> : null}
    </AppScreen>
  );
}

export function FlightBanner({ title = 'Book flight tickets', text = 'Search routes, compare fares and pick the flight that suits you.', eyebrow = 'LEMONTRIP / FLIGHTS', image = BANNER }: { title?: string; text?: string; eyebrow?: string; image?: ImageSourcePropType }) {
  return (
    <HeroBox image={image} style={s.hero}>
      <LinearGradient pointerEvents="none" colors={['rgba(8,34,52,0.78)', 'rgba(8,34,52,0.45)', 'rgba(8,34,52,0.05)']} locations={[0, 0.55, 1]} start={{ x: 0, y: 0.4 }} end={{ x: 1, y: 0.6 }} style={StyleSheet.absoluteFill} />
      <View style={s.heroCopy}>
        <Text style={s.eyebrowLight}>{eyebrow}</Text>
        <Text style={s.bannerTitle} numberOfLines={2}>{title}</Text>
        <Text style={s.bannerText} numberOfLines={2}>{text}</Text>
      </View>
    </HeroBox>
  );
}

export function FlightSteps({ current, steps = STEPS, overlap = true }: { current: number; steps?: readonly string[]; overlap?: boolean }) {
  const inset = `${100 / (steps.length * 2)}%` as const;
  return (
    <View style={[s.card, s.pgCard, overlap && s.pgOverlap]} accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: steps.length, now: current + 1 }}>
      <View style={s.stepsRow}>
        <View pointerEvents="none" style={[s.track, { left: inset, right: inset }]}><View style={[s.trackFill, { width: `${(current / (steps.length - 1)) * 100}%` }]} /></View>
        {steps.map((label, i) => {
          const active = i === current;
          const done = i < current;
          return (
            <View key={label} style={s.stepItem}>
              <View style={[s.dot, (done || active) && s.dotDone]}>
                {done ? <Ionicons name="checkmark" size={14} color={Colors.white} /> : <Text style={[s.dotText, active && s.dotTextOn]}>{i + 1}</Text>}
              </View>
              <Text style={[s.stepLabel, (done || active) && s.stepLabelOn]} numberOfLines={1}>{label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/* ---------- first-step image slider ---------- */

const flightPhoto = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=85`;
/** Swap these ids/labels for your own aircraft photos any time. Slides that fail to load show a branded placeholder. */
export const FLIGHT_GALLERY: { label: string; uri: string }[] = [
  { label: 'Exterior', uri: flightPhoto('photo-1436491865332-7a61a109cc05') },
  { label: 'Cabin interior', uri: flightPhoto('photo-1556388158-158ea5ccacbd') },
  { label: 'Seats', uri: flightPhoto('photo-1517479149777-5f3b1511d5ad') },
  { label: 'Wing view', uri: flightPhoto('photo-1474302770737-173ee21bab63') },
  { label: 'On the runway', uri: flightPhoto('photo-1569154941061-e231b4725ef1') },
];

/** Auto-sliding aircraft photos (exterior, interior, seats). Used on the first flight step only. */
export function FlightGallery({ images = FLIGHT_GALLERY, height = 190, fallbackIcon = 'airplane' }: { images?: { label: string; uri: string }[]; height?: number; fallbackIcon?: IconName }) {
  const { width } = useWindowDimensions();
  const slideWidth = Math.min(width, 760);
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const ref = useRef<ScrollView>(null);
  const activeRef = useRef(0);

  useEffect(() => {
    if (images.length < 2) return;
    const timer = setInterval(() => {
      const next = (activeRef.current + 1) % images.length;
      activeRef.current = next;
      setActive(next);
      ref.current?.scrollTo({ x: next * slideWidth, animated: next !== 0 });
    }, 4000);
    return () => clearInterval(timer);
  }, [images.length, slideWidth]);

  return (
    <View>
      <View style={[s.galFrame, { height }]}>
        <ScrollView
          ref={ref}
          horizontal
          decelerationRate="fast"
          snapToInterval={slideWidth}
          snapToAlignment="start"
          showsHorizontalScrollIndicator={false}
          style={StyleSheet.absoluteFill}
          onMomentumScrollEnd={({ nativeEvent }) => {
            const index = Math.max(0, Math.min(images.length - 1, Math.round(nativeEvent.contentOffset.x / slideWidth)));
            activeRef.current = index;
            setActive(index);
          }}
        >
          {images.map((img, i) => (
            <View key={`${img.label}-${i}`} style={[s.galSlide, { width: slideWidth, height }]}>
              <View style={s.galCard}>
                {failed[i] ? (
                  <View style={s.galFallback}><Ionicons name={fallbackIcon} size={44} color="rgba(255,255,255,0.55)" /></View>
                ) : (
                  <Image accessibilityLabel={`${img.label} photo`} source={{ uri: img.uri }} resizeMode="cover" style={StyleSheet.absoluteFill} onError={() => setFailed((p) => ({ ...p, [i]: true }))} />
                )}
                <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.45)']} style={s.galShade} />
                <View style={s.galLabel}><Text style={s.galLabelText}>{img.label}</Text></View>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
      {images.length > 1 ? (
        <View style={s.galDots}>
          {images.map((img, i) => <View key={`${img.label}-dot-${i}`} style={[s.galDot, i === active && s.galDotOn]} />)}
        </View>
      ) : null}
    </View>
  );
}

/* ---------- segmented progress bar (flight flow) ---------- */

export function FlightProgressBar({ current, steps = STEPS }: { current: number; steps?: readonly string[] }) {
  const count = steps.length;
  const percent = Math.round(((current + 1) / count) * 100);
  return (
    <View style={s.pbCard} accessibilityRole="progressbar" accessibilityLabel={`Step ${current + 1} of ${count}: ${steps[current]}`} accessibilityValue={{ min: 1, max: count, now: current + 1 }}>
      <View style={s.pbHeader}>
        <View style={s.pbBadge}><Text style={s.pbBadgeText}>{current + 1}</Text></View>
        <View style={s.flex}>
          <Text style={s.pbEyebrow}>{`STEP ${current + 1} OF ${count}`}</Text>
          <Text style={s.pbName} numberOfLines={1}>{steps[current]}</Text>
        </View>
        <View style={s.pbPill}><Text style={s.pbPillText}>{`${percent}%`}</Text></View>
      </View>
      <View style={s.pbBars}>
        {steps.map((label, i) => <View key={label} style={[s.pbSeg, i < current && s.pbSegDone, i === current && s.pbSegActive]} />)}
      </View>
      <View style={s.pbLabels}>
        {steps.map((label, i) => <Text key={label} style={[s.pbLabel, i < current && s.pbLabelDone, i === current && s.pbLabelActive]} numberOfLines={1}>{label}</Text>)}
      </View>
    </View>
  );
}

export function FlightHeading({ eyebrow, title, right }: { eyebrow: string; title: string; right?: ReactNode }) {
  return (
    <View style={s.heading}>
      <View style={s.flex}>
        <Text style={s.eyebrow}>{eyebrow}</Text>
        <Text style={s.headingText}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

export function FlightTag({ icon, label }: { icon?: IconName; label: string }) {
  return (
    <View style={s.tag}>
      {icon ? <Ionicons name={icon} size={13} color={BRAND} /> : null}
      <Text style={s.tagText} numberOfLines={1}>{label}</Text>
    </View>
  );
}


export function FlightSummaryCard({ offer, fare, date }: { offer: FlightOffer; fare?: FlightFareOption; date?: string }) {
  const stops = offer.stops === 0 ? 'Nonstop' : `${offer.stops} ${offer.stops === 1 ? 'stop' : 'stops'}`;
  return (
    <View style={s.card}>
      <View style={s.sumTop}>
        <AirlineBadge offer={offer} size={52} />
        <View style={s.flex}>
          <Text style={s.sumName} numberOfLines={1}>{offer.airline.name}</Text>
          <Text style={s.sumMeta} numberOfLines={1}>{offer.flightNumber} · {fare?.name?.replace(/\s*·\s*sample/i, '') ?? 'Standard'}</Text>
        </View>
        <FlightTag label={stops} />
      </View>
      <View style={s.sumTimes}>
        <View style={s.sumEnd}>
          <Text style={s.sumTime}>{formatTime(offer.departure.time)}</Text>
          <Text style={s.sumCode}>{offer.departure.airportCode}</Text>
          {date ? <Text style={s.sumDate}>{date}</Text> : null}
        </View>
        <View style={s.sumMid}>
          <Text style={s.sumMidText}>{formatDuration(offer.durationMinutes)}</Text>
          <View style={s.sumRoute}>
            <View style={s.sumDot} /><View style={s.sumRule} />
            <Ionicons name="airplane" size={14} color={BRAND} />
            <View style={s.sumRule} /><View style={s.sumDot} />
          </View>
          <Text style={s.sumMidText}>{stops}</Text>
        </View>
        <View style={[s.sumEnd, { alignItems: 'flex-end' }]}>
          <Text style={s.sumTime}>{formatTime(offer.arrival.time)}</Text>
          <Text style={s.sumCode}>{offer.arrival.airportCode}</Text>
          {date ? <Text style={s.sumDate}>{date}</Text> : null}
        </View>
      </View>
    </View>
  );
}

export function FlightProgress({ current }: { current: 0 | 1 | 2 | 3 | 4 | 5 }) {
  return <StepProgress steps={STEPS} current={current} />;
}

/** Compact flight recap used on travellers / seats / payment screens (mirrors the train JourneySummary). */
export function FlightJourney({ offer, fare, date }: { offer: FlightOffer; fare?: FlightFareOption; date?: string }) {
  return (
    <View style={s.summary}>
      <View style={s.summaryTop}>
        <AirlineBadge offer={offer} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.summaryName} numberOfLines={1}>{offer.airline.name}</Text>
          <Text style={s.summaryMeta} numberOfLines={1}>{offer.flightNumber}  ·  {fare?.name?.replace(/\s*·\s*sample/i, '') ?? 'Standard'}</Text>
        </View>
        <Pill label={offer.stops === 0 ? 'Nonstop' : `${offer.stops} stop${offer.stops > 1 ? 's' : ''}`} tone="neutral" />
      </View>
      <View style={s.times}>
        <TimeBlock time={formatTime(offer.departure.time)} code={offer.departure.airportCode} sub={date} />
        <FlightRouteLine offer={offer} />
        <TimeBlock time={formatTime(offer.arrival.time)} code={offer.arrival.airportCode} align="right" />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  galFrame: { alignSelf: 'stretch', width: '100%', marginTop: 12, overflow: 'hidden' },
  galSlide: { paddingHorizontal: 10 },
  galCard: { flex: 1, borderRadius: 22, overflow: 'hidden', backgroundColor: '#0E3B52' },
  galFallback: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: BRAND },
  galShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 70 },
  galLabel: { position: 'absolute', left: 12, bottom: 12, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.5)' },
  galLabelText: { fontFamily: INTER.semibold, fontSize: 12, color: Colors.white },
  galDots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 10, marginBottom: 2 },
  galDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#C6D0CC' },
  galDotOn: { width: 18, backgroundColor: BRAND },
  pbCard: { ...Ui.card, marginHorizontal: 10, marginTop: 8, marginBottom: 12, paddingVertical: 14, paddingHorizontal: 14, borderRadius: 22, backgroundColor: Colors.surface },
  pbHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pbBadge: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: BRAND },
  pbBadgeText: { fontFamily: INTER.extrabold, fontSize: 16, color: Colors.white },
  pbEyebrow: { fontFamily: INTER.semibold, fontSize: 10, letterSpacing: 1.4, color: Colors.textLight },
  pbName: { fontFamily: INTER.extrabold, fontSize: 17, color: Colors.textDark, marginTop: 1 },
  pbPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, backgroundColor: '#E7F1ED' },
  pbPillText: { fontFamily: INTER.extrabold, fontSize: 12, color: BRAND },
  pbBars: { flexDirection: 'row', gap: 5, marginTop: 14 },
  pbSeg: { flex: 1, height: 6, borderRadius: 3, backgroundColor: Colors.border },
  pbSegDone: { backgroundColor: BRAND },
  pbSegActive: { backgroundColor: Colors.accent, borderWidth: 1, borderColor: BRAND },
  pbLabels: { flexDirection: 'row', gap: 5, marginTop: 7 },
  pbLabel: { flex: 1, textAlign: 'center', fontFamily: INTER.regular, fontSize: 10, color: Colors.textLight },
  pbLabelDone: { fontFamily: INTER.semibold, color: BRAND },
  pbLabelActive: { fontFamily: INTER.extrabold, color: Colors.textDark },
  sumTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sumName: { fontFamily: INTER.bold, color: BRAND, fontSize: TextSize.bodyLarge },
  sumMeta: { fontFamily: INTER.regular, color: Colors.textLight, fontSize: TextSize.caption, marginTop: 2 },
  sumTimes: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 18 },
  sumEnd: { minWidth: 84 },
  sumTime: { fontFamily: INTER.extrabold, color: BRAND, fontSize: TextSize.displaySmall },
  sumCode: { fontFamily: INTER.bold, color: BRAND, fontSize: TextSize.body, marginTop: 6 },
  sumDate: { fontFamily: INTER.regular, color: Colors.textLight, fontSize: TextSize.caption, marginTop: 4 },
  sumMid: { flex: 1, alignItems: 'center', gap: 6 },
  sumMidText: { fontFamily: INTER.regular, color: Colors.textLight, fontSize: TextSize.caption },
  sumRoute: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center' },
  sumDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: BRAND },
  sumRule: { flex: 1, height: 1.5, backgroundColor: Colors.borderStrong },
  flex: { flex: 1, minWidth: 0 },
  header: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: Colors.surface },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20 },
  headerTitle: { fontFamily: INTER.bold, flex: 1, color: '#000000', fontSize: TextSize.title },
  gearButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20 },
  hero: { alignSelf: 'stretch', width: '100%', overflow: 'hidden', minHeight: 190, paddingTop: 14, paddingBottom: 48, paddingHorizontal: 16, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, backgroundColor: '#0E3B52', justifyContent: 'flex-end' },
  heroCopy: { width: '78%', paddingTop: 30 },
  pgCard: { marginBottom: 12, paddingVertical: 12, paddingHorizontal: 4 },
  pgOverlap: { marginTop: -34 },
  eyebrowLight: { fontFamily: INTER.semibold, color: Colors.white, fontSize: 11, letterSpacing: 1.2 },
  bannerTitle: { fontFamily: INTER.extrabold, color: Colors.white, fontSize: 24, lineHeight: 28, marginTop: 6 },
  bannerText: { color: Colors.white, fontFamily: INTER.regular, fontSize: 11, lineHeight: 16, marginTop: 10 },
  card: { ...Ui.card, marginHorizontal: 10, marginBottom: 12, padding: 14, borderRadius: 22, backgroundColor: Colors.surface },
  flexLight: { backgroundColor: Colors.white },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 },
  eyebrow: { fontFamily: INTER.extrabold, color: BRAND, fontSize: 11, letterSpacing: 1.2 },
  headingText: { fontFamily: INTER.extrabold, color: Colors.textDark, fontSize: 16, marginTop: 2 },
  stepsRow: { flexDirection: 'row' },
  track: { position: 'absolute', top: 14, height: 2, borderRadius: 1, backgroundColor: Colors.border },
  stepItem: { flex: 1, minWidth: 0, alignItems: 'center' },
  halo: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  haloOn: { backgroundColor: Colors.accentSoft },
  dot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.borderStrong },
  dotDone: { backgroundColor: BRAND, borderColor: BRAND },
  dotText: { fontFamily: INTER.semibold, fontSize: 12, color: Colors.textLight },
  dotTextOn: { color: Colors.white },
  stepLabel: { marginTop: 5, maxWidth: '100%', fontFamily: INTER.regular, fontSize: 11, color: Colors.textLight },
  stepLabelOn: { fontFamily: INTER.semibold, color: BRAND },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, backgroundColor: '#E3EFE9' },
  tagText: { fontFamily: INTER.semibold, color: BRAND, fontSize: TextSize.caption },
  footerWrap: { backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border },
  trackFill: { height: 2, backgroundColor: BRAND },
  summary: { ...Ui.card, marginHorizontal: 10, marginBottom: 12, padding: 14, borderRadius: 22 },
  summaryTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  summaryName: { fontFamily: INTER.extrabold, fontSize: TextSize.bodyLarge, color: Colors.textDark },
  summaryMeta: { fontFamily: INTER.regular, fontSize: TextSize.caption, color: Colors.textLight, marginTop: 2 },
  times: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 16 },
});