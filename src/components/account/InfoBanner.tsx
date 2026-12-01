import { Text } from '@/components/ui/Text';
import { Colors } from '@/constants/colors';
import { Image, StyleSheet, View } from 'react-native';

// Same type scale as Explore.
const TextSize = { body: 13, heading: 18 } as const;
const BRAND = '#103D30';

/** Mint "Where will you go next?"-style card used instead of the top banner on account pages. */
export function InfoBanner({ title, text, flush, white, lato, neutral }: { title: string; text: string; flush?: boolean; white?: boolean; lato?: boolean; neutral?: boolean }) {
  return (
    <View style={[s.card, flush && s.flush, white && s.white, neutral && s.neutral]}>
      <View style={s.copy}>
        <Text style={[s.title, lato && s.titleLato]}>{title}</Text>
        <Text style={[s.text, lato && s.textLato]}>{text}</Text>
      </View>
      <Image source={require('../../../assets/images/profile-banner.png')} style={s.art} resizeMode="contain" />
    </View>
  );
}

const s = StyleSheet.create({
  card: { marginHorizontal: 16, marginTop: 14, marginBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 18, borderRadius: 18, backgroundColor: Colors.surfaceMuted },
  flush: { marginHorizontal: 0 },
  white: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#1E8E3E', borderRadius: 22 },
  neutral: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong, borderRadius: 22 },
  copy: { flex: 1, minWidth: 0 },
  title: { color: BRAND, fontFamily: 'Inter-ExtraBold', fontSize: TextSize.heading },
  text: { color: BRAND, fontFamily: 'Inter-Regular', fontSize: TextSize.body, lineHeight: 19, marginTop: 4 },
  titleLato: { fontFamily: 'Lato-Black' },
  textLato: { fontFamily: 'Lato-Regular' },
  art: { width: 120, height: 80 },
});