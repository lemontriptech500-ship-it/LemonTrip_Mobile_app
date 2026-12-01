import { TouchableOpacity } from '@/components/ui/Pressable';
import { Text, TextInput } from '@/components/ui/Text';
import { FontWeight, FontFamily } from '@/constants/typography';
import { InfoBanner } from '@/components/account/InfoBanner';
import { AppScreen } from '@/components/AppScreen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Colors } from '@/constants/colors';
import { Ui } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import type { ReactNode, Ref } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ImageSourcePropType, type TextInputProps } from 'react-native';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export const goTo = (path: string) => router.push(path as Href);
// Same slightly smaller type scale as Explore.
const TextSize = { micro: 10, caption: 11, body: 13, bodyLarge: 14, title: 16, heading: 18, displaySmall: 20, display: 24 } as const;

export const goBackOr = (fallback: string) => (router.canGoBack() ? router.back() : router.replace(fallback as Href));

/** Page shell for help-style screens: brand header, scrollable body, optional sticky footer. */
export function SupportPage({ title, subtitle, eyebrow = 'LEMONTRIP / SUPPORT', onBack, footer, scrollRef, onContentSizeChange, hero, promo, accountStyle, children }: { promo?: { title: string; text: string }; hero?: { image: ImageSourcePropType; topTitle?: string; onSettings?: () => void }; title: string; subtitle?: string; eyebrow?: string; onBack?: () => void; footer?: ReactNode; scrollRef?: Ref<ScrollView>; onContentSizeChange?: (width: number, height: number) => void; accountStyle?: boolean; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const back = onBack ?? (() => goBackOr('/settings'));
  return (
    <AppScreen headerTone={hero || accountStyle ? 'light' : 'brand'} lato={accountStyle}>
      <View style={[s.root, accountStyle && s.rootAccount]}>
      {hero || accountStyle ? (
        <View style={s.topBar}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={back} style={s.topBtn}>
            <Ionicons name="arrow-back" size={22} color={accountStyle ? '#000000' : Colors.textDark} />
          </TouchableOpacity>
          <Text style={[s.topTitle, accountStyle && s.accountTopTitle]}>{hero?.topTitle ?? title}</Text>
          {hero?.onSettings ? (
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Settings" onPress={hero.onSettings} style={[s.topBtn, !accountStyle && s.topBtnTint]}>
              <Ionicons name="settings-outline" size={20} color={accountStyle ? '#000000' : Colors.primary} />
            </TouchableOpacity>
          ) : <View style={s.topBtn} />}
        </View>
      ) : null}
      <KeyboardAvoidingView style={[s.flex, accountStyle && s.rootAccount]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} onContentSizeChange={onContentSizeChange} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
          {promo ? accountStyle ? <InfoBanner neutral lato title={promo.title} text={promo.text} /> : <InfoBanner title={promo.title} text={promo.text} /> : hero ? (
            <View style={s.heroWrap}>
              <View style={s.hero}>
                <Image source={hero.image} resizeMode="cover" style={s.heroImg} />
                <View style={s.heroCopy}>
                  <Text style={s.heroEyebrow}>{eyebrow}</Text>
                  <Text style={s.heroTitle} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
                  {subtitle ? <Text style={s.heroSub} numberOfLines={2}>{subtitle}</Text> : null}
                </View>
              </View>
            </View>
          ) : accountStyle ? null : (
            <ScreenHeader title={title} subtitle={subtitle} eyebrow={eyebrow} onBack={onBack ?? (() => goBackOr('/settings'))} />
          )}
          {children}
        </ScrollView>
        {footer ? <View style={s.footer}><View style={[s.footerInner, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>{footer}</View></View> : null}
      </KeyboardAvoidingView>
      </View>
    </AppScreen>
  );
}

export function SupportCard({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function SupportHeading({ eyebrow, title, right, lato }: { eyebrow?: string; title: string; right?: ReactNode; lato?: boolean }) {
  return (
    <View style={s.heading}>
      <View style={{ flex: 1, minWidth: 0 }}>
        {eyebrow ? <Text style={[s.eyebrow, lato && s.latoBlack]}>{eyebrow}</Text> : null}
        <Text style={[s.headingText, lato && s.latoBlack]}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

/** Icon tile + title + optional detail + chevron. Put several inside a SupportCard with `last` on the final one. */
export function SupportItem({ icon, title, detail, onPress, last = false, trailing, tone }: { tone?: 'mint' | 'plain'; icon: IconName; title: string; detail?: string; onPress: () => void; last?: boolean; trailing?: ReactNode }) {
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={title} onPress={onPress} activeOpacity={0.7} style={[s.item, !last && s.itemDivider]}>
      <View style={[s.itemIcon, tone === 'mint' && s.itemIconMint, tone === 'plain' && s.itemIconPlain]}><Ionicons name={icon} size={19} color={tone === 'plain' ? '#000000' : Colors.primary} /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[s.itemTitle, tone === 'plain' && s.latoBold]}>{title}</Text>
          {detail ? <Text style={[s.itemDetail, tone === 'plain' && s.latoRegular]} numberOfLines={2}>{detail}</Text> : null}
      </View>
      {trailing ?? <Ionicons name="chevron-forward" size={16} color={tone === 'plain' ? '#1E8E3E' : Colors.textLight} />}
    </TouchableOpacity>
  );
}

export function SupportField({ label, error, multiline, counter, leftIcon, ...input }: TextInputProps & { label: string; error?: string; counter?: string; leftIcon?: IconName }) {
  return (
    <View style={s.field}>
      <View style={s.fieldHead}><Text style={s.fieldLabel}>{label.toUpperCase()}</Text>{counter ? <Text style={s.counter}>{counter}</Text> : null}</View>
      <View>
        {leftIcon ? <View pointerEvents="none" style={s.fieldIcon}><Ionicons name={leftIcon} size={20} color={Colors.textDark} /></View> : null}
        <TextInput
          {...input}
          multiline={multiline}
          accessibilityLabel={label}
          placeholderTextColor={Colors.textLight}
          style={[s.input, multiline && s.inputMulti, !!error && s.inputError, !!leftIcon && { paddingLeft: 46 }]}
        />
      </View>
      {error ? <Text accessibilityRole="alert" style={s.errorText}>{error}</Text> : null}
    </View>
  );
}

export function SupportChip({ label, selected, onPress, icon, disabled }: { label: string; selected?: boolean; onPress: () => void; icon?: IconName; disabled?: boolean }) {
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityState={{ selected: !!selected, disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.chip, selected && s.chipOn]}>
      {icon ? <Ionicons name={icon} size={14} color={selected ? Colors.white : Colors.primary} /> : null}
      <Text style={[s.chipText, selected && s.chipTextOn]}>{label}</Text>
    </TouchableOpacity>
  );
}

export function SupportButton({ label, onPress, icon, loading, disabled, variant = 'accent', lato }: { label: string; onPress: () => void; icon?: IconName; loading?: boolean; disabled?: boolean; variant?: 'accent' | 'outline' | 'soft' | 'dark'; lato?: boolean }) {
  const off = !!loading || !!disabled;
  const bg = variant === 'dark' ? '#103D30' : variant === 'accent' ? Colors.accent : variant === 'soft' ? Colors.surfaceMuted : Colors.surface;
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: off, busy: !!loading }} disabled={off} onPress={onPress} activeOpacity={0.85} style={[s.button, { backgroundColor: bg }, variant === 'outline' && s.buttonOutline, off && { opacity: 0.55 }]}>
      {loading ? <ActivityIndicator color={Colors.primaryDark} /> : <><Text style={[s.buttonText, variant === 'dark' && s.buttonTextDark, lato && s.latoBlack]}>{label}</Text>{icon ? <Ionicons name={icon} size={18} color={variant === 'dark' ? Colors.white : Colors.primaryDark} /> : null}</>}
    </TouchableOpacity>
  );
}

export function SupportNotice({ children, tone = 'info', icon, neutral }: { children: ReactNode; tone?: 'info' | 'error' | 'good'; icon?: IconName; neutral?: boolean }) {
  const bg = tone === 'error' ? Colors.errorSoft : tone === 'good' ? Colors.successSoft : Colors.surfaceMuted;
  const fg = tone === 'error' ? Colors.error : tone === 'good' ? Colors.success : Colors.primary;
  return (
    <View accessibilityRole={tone === 'error' ? 'alert' : undefined} style={[s.notice, { backgroundColor: bg }, neutral && s.noticeNeutral]}>
      <Ionicons name={icon ?? (tone === 'error' ? 'alert-circle' : tone === 'good' ? 'checkmark-circle' : 'information-circle-outline')} size={18} color={neutral ? '#000000' : fg} style={{ marginTop: 1 }} />
      <Text style={[s.noticeText, neutral && s.latoRegular, tone === 'error' && { color: Colors.error }]}>{children}</Text>
    </View>
  );
}

export const kit = { margin: Ui.space.page };

const s = StyleSheet.create({
  root: { flex: 1 },
  rootAccount: { backgroundColor: '#FFFFFF' },
  flex: { flex: 1 },
  heroWrap: { paddingHorizontal: Ui.space.page, marginTop: 14, marginBottom: 16 },
  hero: { width: '100%', aspectRatio: 2170 / 725, borderRadius: 22, overflow: 'hidden', justifyContent: 'center', backgroundColor: '#103D30' },
  heroCopy: { width: '62%', paddingLeft: 18 },
  heroImg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  topBar: { backgroundColor: Colors.surface, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: Ui.space.page },
  topBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  topBtnTint: { backgroundColor: Colors.successSoft },
  topTitle: { flex: 1, fontFamily: 'Inter-Bold', fontSize: TextSize.title, color: '#103D30' },
  accountTopTitle: { fontFamily: 'Lato-Bold', color: '#000000' },
  latoRegular: { fontFamily: 'Lato-Regular' },
  latoBold: { fontFamily: 'Lato-Bold' },
  latoBlack: { fontFamily: 'Lato-Black' },
  heroEyebrow: { fontFamily: 'Inter-ExtraBold', fontSize: TextSize.micro, letterSpacing: 1.2, color: Colors.accent, marginBottom: 4 },
  heroTitle: { fontFamily: 'Inter-ExtraBold', fontSize: TextSize.displaySmall, color: '#FFFFFF' },
  heroSub: { fontFamily: 'Inter-Regular', fontSize: TextSize.body, lineHeight: 18, color: Colors.onDarkMuted, marginTop: 4 },
  page: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingBottom: 28 },
  card: { ...Ui.card, marginHorizontal: Ui.space.page, marginBottom: 14, padding: Ui.space.card },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  eyebrow: { ...Ui.eyebrow, color: Colors.secondary, marginBottom: 3 },
  headingText: { fontFamily: FontFamily.sans, fontSize: TextSize.title, fontWeight: FontWeight.extraBold, color: Colors.textDark },
  item: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  itemDivider: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  itemIconMint: { backgroundColor: Colors.successSoft, borderRadius: 20 },
  itemIconPlain: { backgroundColor: 'transparent' },
  itemIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.accentSoft },
  itemTitle: { fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, fontWeight: FontWeight.extraBold, color: Colors.textDark },
  itemDetail: { fontFamily: FontFamily.sans, fontSize: TextSize.caption, lineHeight: 17, color: Colors.textLight, marginTop: 2 },
  field: { marginBottom: 14 },
  fieldHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  fieldLabel: { fontFamily: FontFamily.sans, fontSize: TextSize.micro, fontWeight: FontWeight.extraBold, letterSpacing: 0.9, color: Colors.textLight },
  counter: { fontFamily: FontFamily.sans, fontSize: TextSize.micro, color: Colors.textLight },
  input: { minHeight: Ui.field.minHeight, paddingHorizontal: 14, paddingVertical: 10, borderRadius: Ui.field.borderRadius, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.background, fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, color: Colors.textDark },
  inputMulti: { minHeight: 130, textAlignVertical: 'top', paddingTop: 12 },
  inputError: { borderColor: Colors.error, backgroundColor: Colors.errorSoft },
  errorText: { fontFamily: FontFamily.sans, fontSize: TextSize.caption, color: Colors.error, marginTop: 5 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 38, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: Colors.surface },
  chipOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.bold, color: Colors.textDark },
  chipTextOn: { color: Colors.white },
  button: { ...Ui.button, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 18 },
  buttonTextDark: { color: Colors.white },
  fieldIcon: { position: 'absolute', left: 16, top: 0, bottom: 0, justifyContent: 'center' },
  buttonOutline: { borderWidth: 1, borderColor: Colors.borderStrong },
  buttonText: { fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.extraBold, color: Colors.primaryDark },
  notice: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 16, marginHorizontal: Ui.space.page, marginBottom: 14 },
  noticeNeutral: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  noticeText: { flex: 1, fontFamily: FontFamily.sans, fontSize: TextSize.body, lineHeight: 19, color: Colors.textDark },
  footer: { backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border },
  footerInner: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: Ui.space.page, paddingVertical: 12 },
});