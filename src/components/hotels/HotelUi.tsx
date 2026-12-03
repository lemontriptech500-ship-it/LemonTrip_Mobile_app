/**
 * Hotel flow UI kit. Same look as the holiday-package flow: top bar, segmented step tracker,
 * white rounded cards and dark green actions. Layout primitives still come from the shared train kit.
 */
import { Text } from '@/components/ui/Text';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { Colors } from '@/constants/colors';
import { Ui } from '@/constants/theme';
import { FlowScreen as BaseFlowScreen, Notice as BaseNotice, Pill as BasePill, PrimaryButton as BasePrimaryButton } from '@/components/trains/TrainUi';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

export {
  Chip, EmptyState, Field, FooterBar, Row,
  goBackOr, goTo, replaceTo,
} from '@/components/trains/TrainUi';

export const HOTEL_ROUTES = {
  results: '/(tabs)/explore/hotels',
  details: '/(tabs)/explore/hotel-details',
  guests: '/(tabs)/explore/hotel-guests',
  review: '/(tabs)/explore/hotel-review',
  payment: '/(tabs)/explore/hotel-payment',
  confirmation: '/(tabs)/explore/hotel-confirmation',
} as const;

export function FlowScreen(props: ComponentProps<typeof BaseFlowScreen>) {
  return <BaseFlowScreen {...props} headerTone="light" />;
}

const GREEN = '#103D30';
const STEPS = ['Room', 'Guests', 'Review', 'Payment', 'Done'];
const LATO = { regular: 'Lato-Regular', bold: 'Lato-Bold', black: 'Lato-Black' } as const;

/** Top bar (back + title + settings). The photo hero was removed; title/subtitle props are kept so existing screens still compile. */
export function HotelHeader({ onBack, compactTopBar = false }: { title?: string; subtitle?: string; onBack?: () => void; eyebrow?: string; compactTopBar?: boolean; rightAction?: unknown }) {
  return (
    <View style={[s.topBar, compactTopBar && s.topBarCompact]}>
      {onBack ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack} style={s.backBtn}><Ionicons name="arrow-back" size={22} color="#000000" /></TouchableOpacity> : <View style={s.backBtn} />}
      <Text accessibilityRole="header" style={s.topTitle}>Hotels</Text>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings' as never)} style={s.backBtn}><Ionicons name="settings-outline" size={20} color="#000000" /></TouchableOpacity>
    </View>
  );
}

/** Auto-sliding photos of the hotel itself. First step only. */
export function HotelGallery({ images, name, height = 200 }: { images: string[]; name: string; height?: number }) {
  const { width } = useWindowDimensions();
  const slideWidth = Math.min(width, 760);
  const list = [...new Set(images.filter(Boolean))];
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const ref = useRef<ScrollView>(null);
  const activeRef = useRef(0);

  useEffect(() => {
    if (list.length < 2) return;
    const timer = setInterval(() => {
      const next = (activeRef.current + 1) % list.length;
      activeRef.current = next;
      setActive(next);
      ref.current?.scrollTo({ x: next * slideWidth, animated: next !== 0 });
    }, 4000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.length, slideWidth]);

  if (!list.length) return null;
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
            const index = Math.max(0, Math.min(list.length - 1, Math.round(nativeEvent.contentOffset.x / slideWidth)));
            activeRef.current = index;
            setActive(index);
          }}
        >
          {list.map((uri, i) => (
            <View key={`${uri}-${i}`} style={[s.galSlide, { width: slideWidth, height }]}>
              <View style={s.galCard}>
                {failed[i] ? (
                  <View style={s.galFallback}><Ionicons name="bed-outline" size={44} color="rgba(255,255,255,0.55)" /></View>
                ) : (
                  <Image accessibilityLabel={`${name} photo ${i + 1}`} source={{ uri }} resizeMode="cover" style={StyleSheet.absoluteFill} onError={() => setFailed((p) => ({ ...p, [i]: true }))} />
                )}
                <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.4)']} style={s.galShade} />
                <View style={s.galCount}><Ionicons name="images-outline" size={13} color={Colors.white} /><Text style={s.galCountText}>{`${i + 1} / ${list.length}`}</Text></View>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
      {list.length > 1 ? (
        <View style={s.galDots}>
          {list.map((uri, i) => <View key={`${uri}-dot-${i}`} style={[s.galDot, i === active && s.galDotOn]} />)}
        </View>
      ) : null}
    </View>
  );
}

/** Segmented step tracker for the hotel flow. `overlap` is ignored now that there is no hero to overlap. */
export function HotelProgress({ current }: { current: 0 | 1 | 2 | 3 | 4; overlap?: boolean }) {
  const count = STEPS.length;
  const percent = Math.round(((current + 1) / count) * 100);
  return (
    <View style={s.pbCard} accessibilityRole="progressbar" accessibilityLabel={`Step ${current + 1} of ${count}: ${STEPS[current]}`} accessibilityValue={{ min: 1, max: count, now: current + 1 }}>
      <View style={s.pbHeader}>
        <View style={s.pbBadge}><Text style={s.pbBadgeText}>{current + 1}</Text></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.pbEyebrow}>{`STEP ${current + 1} OF ${count}`}</Text>
          <Text style={s.pbName} numberOfLines={1}>{STEPS[current]}</Text>
        </View>
        <View style={s.pbPill}><Text style={s.pbPillText}>{`${percent}%`}</Text></View>
      </View>
      <View style={s.pbBars}>
        {STEPS.map((label, i) => <View key={label} style={[s.pbSeg, i < current && s.pbSegDone, i === current && s.pbSegActive]} />)}
      </View>
      <View style={s.pbLabels}>
        {STEPS.map((label, i) => <Text key={label} style={[s.pbLabel, i < current && s.pbLabelDone, i === current && s.pbLabelActive]} numberOfLines={1}>{label}</Text>)}
      </View>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: object }) { return <View style={[s.card, style]}>{children}</View>; }

export function SectionTitle({ eyebrow, title, right }: { eyebrow?: string; title: string; right?: ReactNode }) {
  return (
    <View style={s.heading}>
      <View style={{ flex: 1, minWidth: 0 }}>{eyebrow ? <Text style={s.headEyebrow}>{eyebrow}</Text> : null}<Text style={s.headTitle}>{title}</Text></View>
      {right}
    </View>
  );
}

export function PrimaryButton(props: ComponentProps<typeof BasePrimaryButton>) { return <BasePrimaryButton {...props} variant={props.variant === 'soft' ? 'soft' : 'dark'} />; }
export function Pill({ tone, ...rest }: ComponentProps<typeof BasePill>) { return <BasePill {...rest} tone={tone === 'brand' || tone === 'warn' ? 'neutral' : tone} />; }
export function Notice({ tone, ...rest }: ComponentProps<typeof BaseNotice>) { return <BaseNotice {...rest} tone={tone === 'warn' ? 'info' : tone} />; }

const s = StyleSheet.create({
  topBar: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: Colors.surface },
  topBarCompact: { minHeight: 52, paddingVertical: 6 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  topTitle: { flex: 1, fontFamily: LATO.bold, fontSize: 18, color: '#000000' },
  galFrame: { alignSelf: 'stretch', width: '100%', marginTop: 12, overflow: 'hidden' },
  galSlide: { paddingHorizontal: 10 },
  galCard: { flex: 1, borderRadius: 22, overflow: 'hidden', backgroundColor: '#0E3B52' },
  galFallback: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: GREEN },
  galShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 60 },
  galCount: { position: 'absolute', right: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.5)' },
  galCountText: { fontFamily: LATO.bold, fontSize: 11, color: Colors.white },
  galDots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 10, marginBottom: 2 },
  galDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#C6D0CC' },
  galDotOn: { width: 18, backgroundColor: GREEN },
  pbCard: { ...Ui.card, marginHorizontal: 10, marginTop: 8, marginBottom: 12, paddingVertical: 14, paddingHorizontal: 14, borderRadius: 22 },
  pbHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pbBadge: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: GREEN },
  pbBadgeText: { fontFamily: LATO.black, fontSize: 16, color: Colors.white },
  pbEyebrow: { fontFamily: LATO.bold, fontSize: 10, letterSpacing: 1.4, color: Colors.textLight },
  pbName: { fontFamily: LATO.black, fontSize: 17, color: Colors.textDark, marginTop: 1 },
  pbPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, backgroundColor: '#E7F1ED' },
  pbPillText: { fontFamily: LATO.black, fontSize: 12, color: GREEN },
  pbBars: { flexDirection: 'row', gap: 5, marginTop: 14 },
  pbSeg: { flex: 1, height: 6, borderRadius: 3, backgroundColor: Colors.border },
  pbSegDone: { backgroundColor: GREEN },
  pbSegActive: { backgroundColor: Colors.accent, borderWidth: 1, borderColor: GREEN },
  pbLabels: { flexDirection: 'row', gap: 5, marginTop: 7 },
  pbLabel: { flex: 1, textAlign: 'center', fontFamily: LATO.regular, fontSize: 10, color: Colors.textLight },
  pbLabelDone: { fontFamily: LATO.bold, color: GREEN },
  pbLabelActive: { fontFamily: LATO.black, color: Colors.textDark },
  card: { ...Ui.card, marginHorizontal: 10, marginBottom: 12, padding: 14, borderRadius: 22 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  headEyebrow: { fontFamily: LATO.black, fontSize: 11, letterSpacing: 1.2, color: GREEN },
  headTitle: { fontFamily: LATO.black, fontSize: 16, color: Colors.textDark, marginTop: 2 },
});