import { TouchableOpacity } from '@/components/ui/Pressable';
import { TextSize } from '@/constants/typography';
import { Text } from '@/components/ui/Text';
import { Colors } from '@/constants/colors';
import { Ui } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

const GREEN = '#103D30';

/** White top bar: back, title, mint settings gear. */
export function ServiceTopBar({ title, fallback = '/(tabs)/explore', titleFontFamily = 'Inter-Bold', compact = false }: { title: string; fallback?: string; titleFontFamily?: 'Inter-Bold' | 'Lato-Bold'; compact?: boolean }) {
  return (
    <View style={[s.topBar, compact && s.topBarCompact]}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback as never))} style={s.topBtn}>
        <Ionicons name="arrow-back" size={22} color={GREEN} />
      </TouchableOpacity>
      <Text accessibilityRole="header" style={[s.topTitle, { fontFamily: titleFontFamily }]}>{title}</Text>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings' as never)} style={[s.topBtn, s.topBtnTint]}>
        <Ionicons name="settings-outline" size={20} color={GREEN} />
      </TouchableOpacity>
    </View>
  );
}

type ServiceBannerProps = { eyebrow: string; title: string; subtitle: string; image?: ImageSourcePropType; aspectRatio?: number; tone?: 'light' | 'dark'; copyWidth?: `${number}%`; large?: boolean; scrim?: boolean; copyPosition?: 'center' | 'bottomLeft' };

const DEFAULT_BANNER = require('../../../assets/images/Emerald Skies Travel Banner.png') as ImageSourcePropType;

/** Banner image with text on the left. Image is the shared travel banner for now. */
export function ServiceBanner({ eyebrow, title, subtitle, image = DEFAULT_BANNER, aspectRatio, tone = 'light', copyWidth, large, scrim, copyPosition }: ServiceBannerProps) {
  return (
    <View style={s.bannerWrap}>
      <View style={[s.banner, aspectRatio ? { aspectRatio } : null, copyPosition === 'bottomLeft' && s.bannerBottomLeft]}>
        <Image source={image} resizeMode="cover" style={s.bannerImg} />
        {scrim ? <View pointerEvents="none" style={s.bannerScrim} /> : null}
        <View style={[s.bannerCopy, copyWidth ? { width: copyWidth } : null, copyPosition === 'bottomLeft' && s.bannerCopyBottomLeft]}>
          <Text style={[s.bannerEyebrow, tone === 'dark' && s.bannerEyebrowDark, large && s.bannerEyebrowLg]} numberOfLines={1}>{eyebrow}</Text>
          <Text style={[s.bannerTitle, tone === 'dark' && s.bannerTitleDark, large && s.bannerTitleLg]} numberOfLines={2}>{title}</Text>
          <Text style={[s.bannerSub, tone === 'dark' && s.bannerSubDark, large && s.bannerSubLg]} numberOfLines={2}>{subtitle}</Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  topBar: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: Colors.surface },
  topBarCompact: { minHeight: 52, paddingVertical: 6 },
  topBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  topBtnTint: { backgroundColor: Colors.successSoft },
  topTitle: { flex: 1, fontFamily: 'Inter-Bold', fontSize: TextSize.title, color: GREEN },
  bannerWrap: { paddingHorizontal: Ui.space.page, marginTop: 14, marginBottom: 16 },
  banner: { width: '100%', aspectRatio: 2172 / 724, borderRadius: 22, overflow: 'hidden', justifyContent: 'center', backgroundColor: GREEN },
  bannerBottomLeft: { justifyContent: 'flex-end' },
  bannerImg: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  bannerScrim: { ...StyleSheet.absoluteFillObject, backgroundColor: Colors.heroOverlay },
  bannerCopy: { width: '58%', paddingLeft: 16 },
  bannerCopyBottomLeft: { alignSelf: 'flex-start', alignItems: 'flex-start', paddingRight: 0, paddingBottom: 16 },
  bannerEyebrow: { fontFamily: 'Inter-ExtraBold', fontSize: TextSize.micro, letterSpacing: 0.8, color: Colors.accent },
  bannerTitle: { fontFamily: 'Inter-Bold', fontSize: 18, lineHeight: 22, color: Colors.white, marginTop: 4 },
  bannerSub: { fontFamily: 'Inter-Regular', fontSize: 11, lineHeight: 15, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  bannerEyebrowDark: { color: '#3C4A45' },
  bannerTitleDark: { color: '#103D30' },
  bannerSubDark: { color: '#3C4A45' },
  bannerEyebrowLg: { fontSize: 10, letterSpacing: 0.8 },
  bannerTitleLg: { fontSize: 20, lineHeight: 24 },
  bannerSubLg: { fontSize: 11, lineHeight: 15 },
});
