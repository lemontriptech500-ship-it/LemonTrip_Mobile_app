import { TouchableOpacity } from '@/components/ui/Pressable';
import { FontWeight, FontFamily } from '@/constants/typography';
import { InfoBanner } from '@/components/account/InfoBanner';
// Same slightly smaller type scale as Explore.
const TextSize = { micro: 10, caption: 11, body: 13, bodyLarge: 14, title: 16, heading: 18, displaySmall: 20, display: 24 } as const;
import { Text } from '@/components/ui/Text';
import { AppScreen } from '@/components/AppScreen';
import { Colors } from '@/constants/colors';
import { Ui } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';

// Banner artwork lives in assets/images.
const BANNER = require('../../assets/images/Tropical Travel Essentials in Green.png');

type PolicyProps = { title: string; introduction: string; sections: { title: string; paragraphs: string[] }[]; accountStyle?: boolean };

export function PolicyScreen({ title, introduction, sections, accountStyle }: PolicyProps) {
  const privacy = /privacy/i.test(title);
  // Sections start open; tapping a heading folds it away so long policies are easy to skim.
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const toggle = (key: string) => setClosed((current) => ({ ...current, [key]: !current[key] }));
  const allClosed = sections.length > 0 && sections.every((section) => closed[section.title]);
  const setAll = (value: boolean) => setClosed(Object.fromEntries(sections.map((section) => [section.title, value])));

  return (
    <AppScreen edges={['top']} headerTone="light" lato={accountStyle}>
      <View style={[s.root, accountStyle && s.rootAccount]}>
        <View style={s.topBar}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/settings'))} style={s.topBtn}>
            <Ionicons name="arrow-back" size={22} color={accountStyle ? '#000000' : Colors.textDark} />
          </TouchableOpacity>
          <Text accessibilityRole="header" style={[s.topTitle, accountStyle && s.accountTopTitle]}>{title}</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings' as Href)} style={[s.topBtn, !accountStyle && s.topBtnTint]}>
            <Ionicons name="settings-outline" size={20} color={accountStyle ? '#000000' : Colors.primary} />
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
        {accountStyle ? <InfoBanner neutral lato title={title} text="Clear information for your journey." /> : <InfoBanner title={title} text="Clear information for your journey." />}
        {/* Banner hidden (commented, not deleted)
        <View style={s.bannerWrap}>
          <View style={s.banner}>
            <Image source={BANNER} resizeMode="cover" style={s.bannerImg} />
            <View style={s.bannerCopy}>
              <Text style={s.bannerEyebrow}>LEMONTRIP / LEGAL</Text>
              <Text style={s.bannerTitle} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
              <Text style={s.bannerSub} numberOfLines={2}>Clear information for your journey.</Text>
            </View>
          </View>
        </View>
        */}

        <View style={[s.intro, accountStyle && s.introAccount]}>
          <View style={[s.introIcon, accountStyle && s.introIconAccount]}><Ionicons name={privacy ? 'shield-checkmark-outline' : 'document-text-outline'} size={22} color={accountStyle ? '#000000' : Colors.primaryDark} /></View>
          {accountStyle ? null : <Image source={require('../../assets/images/Minimal Mint Leaf Arcs.png')} resizeMode="cover" style={s.introBg} />}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[s.introLabel, accountStyle && s.accountBold]}>IN SHORT</Text>
            <Text style={[s.introText, accountStyle && s.accountRegular]}>{introduction}</Text>
          </View>
        </View>

        <View style={s.toolbar}>
          <Text style={[s.count, accountStyle && s.accountBold]}>{sections.length} section{sections.length === 1 ? '' : 's'}</Text>
          <TouchableOpacity accessibilityRole="button" onPress={() => setAll(!allClosed)} hitSlop={8}><Text style={[s.toolbarLink, accountStyle && s.accountBold]}>{allClosed ? 'Expand all' : 'Collapse all'}</Text></TouchableOpacity>
        </View>

        {sections.map((section, index) => {
          const open = !closed[section.title];
          return (
            <View key={section.title} style={[s.section, accountStyle && s.sectionAccount]}>
              <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${section.title}, section ${index + 1}`} onPress={() => toggle(section.title)} activeOpacity={0.75} style={s.sectionHead}>
                <View style={[s.number, accountStyle && s.numberAccount]}><Text style={[s.numberText, accountStyle && s.accountBold]}>{String(index + 1).padStart(2, '0')}</Text></View>
                <Text style={[s.sectionTitle, accountStyle && s.accountBlack]}>{section.title}</Text>
                <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={accountStyle ? '#1E8E3E' : Colors.textLight} />
              </TouchableOpacity>
              {open ? <View style={s.sectionBody}>{section.paragraphs.map((paragraph) => <Text key={paragraph} selectable style={[s.copy, accountStyle && s.accountRegular]}>{paragraph}</Text>)}</View> : null}
            </View>
          );
        })}

        <View style={[s.help, accountStyle && s.helpAccount]}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[s.helpTitle, accountStyle && s.accountBlack]}>Questions about this {privacy ? 'policy' : 'agreement'}?</Text>
            <Text style={[s.helpText, accountStyle && s.accountRegular]}>Our team is happy to explain anything in plain words.</Text>
          </View>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Contact support" onPress={() => router.push('/contact' as Href)} style={s.helpButton}>
            <Text style={[s.helpButtonText, accountStyle && s.accountBold]}>Contact us</Text>
            <Ionicons name="arrow-forward" size={15} color={accountStyle ? Colors.white : Colors.primaryDark} />
          </TouchableOpacity>
        </View>
        </ScrollView>
      </View>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  rootAccount: { backgroundColor: '#FFFFFF' },
  topBar: { backgroundColor: Colors.surface, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: Ui.space.page },
  topBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  topBtnTint: { backgroundColor: Colors.successSoft },
  topTitle: { flex: 1, fontFamily: 'Inter-SemiBold', fontSize: 18, color: Colors.textDark },
  accountTopTitle: { fontFamily: 'Lato-Bold', color: '#000000' },
  accountRegular: { fontFamily: 'Lato-Regular' },
  accountBold: { fontFamily: 'Lato-Bold' },
  accountBlack: { fontFamily: 'Lato-Black' },
  introBg: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  bannerWrap: { paddingHorizontal: Ui.space.page, marginTop: 14, marginBottom: 16 },
  banner: { width: '100%', aspectRatio: 2170 / 725, borderRadius: 22, overflow: 'hidden', justifyContent: 'center', backgroundColor: '#103D30' },
  bannerImg: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  bannerCopy: { width: '66%', paddingLeft: 18 },
  bannerEyebrow: { fontFamily: 'Inter-ExtraBold', fontSize: TextSize.micro, letterSpacing: 1.2, color: Colors.accent, marginBottom: 4 },
  bannerTitle: { fontFamily: 'Inter-ExtraBold', fontSize: 22, color: Colors.white },
  bannerSub: { fontFamily: 'Inter-Regular', fontSize: TextSize.body, lineHeight: 18, color: Colors.onDarkMuted, marginTop: 4 },
  page: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingBottom: 28 },
  intro: { flexDirection: 'row', gap: 14, marginHorizontal: Ui.space.page, marginBottom: 16, padding: 18, borderRadius: Ui.radius.card, backgroundColor: Colors.successSoft },
  introAccount: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  introIcon: { overflow: 'hidden', width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface },
  introIconAccount: { backgroundColor: 'transparent' },
  introLabel: { ...Ui.eyebrow, color: Colors.secondary, marginBottom: 4 },
  introText: { fontFamily: FontFamily.sans, fontSize: TextSize.body, lineHeight: 22, color: Colors.textDark },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: Ui.space.page + 4, marginBottom: 10 },
  count: { fontFamily: FontFamily.sans, fontSize: TextSize.caption, fontWeight: FontWeight.bold, color: Colors.textLight },
  toolbarLink: { fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.extraBold, color: Colors.primary },
  section: { ...Ui.card, marginHorizontal: Ui.space.page, marginBottom: 10, overflow: 'hidden' },
  sectionAccount: { backgroundColor: '#FFFFFF', borderColor: Colors.borderStrong },
  sectionHead: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  number: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surfaceMuted },
  numberAccount: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  numberText: { fontFamily: FontFamily.sans, fontSize: TextSize.caption, fontWeight: FontWeight.extraBold, color: Colors.primary },
  sectionTitle: { flex: 1, fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, fontWeight: FontWeight.extraBold, color: Colors.textDark },
  sectionBody: { paddingHorizontal: 16, paddingBottom: 16, paddingLeft: 62 },
  copy: { fontFamily: FontFamily.sans, fontSize: TextSize.body, lineHeight: 23, color: Colors.textLight, marginBottom: 8 },
  help: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: Ui.space.page, marginTop: 6, padding: 16, borderRadius: Ui.radius.card, backgroundColor: Colors.surfaceMuted },
  helpAccount: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  helpTitle: { fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, fontWeight: FontWeight.extraBold, color: '#103D30' },
  helpText: { fontFamily: FontFamily.sans, fontSize: TextSize.caption, lineHeight: 18, color: Colors.textLight, marginTop: 3 },
  helpButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: 14, backgroundColor: '#103D30' },
  helpButtonText: { fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.extraBold, color: Colors.white },
});