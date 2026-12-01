import { useAppLanguage } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
// Same slightly smaller type scale as Explore.
const TextSize = { micro: 10, caption: 11, body: 13, bodyLarge: 14, title: 16, heading: 18, displaySmall: 20, display: 24 } as const;
import { Text } from '@/components/ui/Text';
import { SupportCard, SupportHeading, SupportItem, SupportPage, goTo } from '@/components/support/SupportKit';
import { Colors } from '@/constants/colors';
import { Ui } from '@/constants/theme';
import { supportContact } from '@/constants/navigation';
import { Ionicons } from '@expo/vector-icons';
import { Linking, StyleSheet, View } from 'react-native';

const INTER = { regular: 'Lato-Regular', medium: 'Lato-Regular', semibold: 'Lato-Bold', bold: 'Lato-Bold', extrabold: 'Lato-Black' } as const;
const ACCOUNT_CARD_STYLE = { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong };
type IconName = React.ComponentProps<typeof Ionicons>['name'];

const QUICK: { icon: IconName; label: string; detail: string; route: string }[] = [
  { icon: 'chatbubble-ellipses-outline', label: 'AI Assistant', detail: 'Get instant answers', route: '/assistant' },
  { icon: 'mail-open-outline', label: 'Contact Us', detail: 'Send us a message', route: '/contact' },
  { icon: 'document-text-outline', label: 'My Requests', detail: 'Track your queries', route: '/manage/support-requests' },
];

export default function HelpScreen() {
  useAppLanguage();
  const openExternal = (url: string) => { Linking.openURL(url).catch(() => undefined); };

  return (
    <SupportPage
      promo={{ title: 'How can we help?', text: 'Answers, guides and a real team behind them.' }} eyebrow="LEMONTRIP SUPPORT"
      title="How can we help?"
      subtitle="Answers, guides and a real team behind them."
      hero={{ image: require('../../assets/images/Emerald Customer Support Headset Banner.png'), topTitle: 'Help & Support', onSettings: () => goTo('/settings') }}
      accountStyle
    >
      <View style={s.quick}>
        {QUICK.map((q) => (
          <TouchableOpacity key={q.label} accessibilityRole="button" accessibilityLabel={q.label} onPress={() => goTo(q.route)} style={s.quickItem}>
            <View style={s.quickIcon}>
              <Ionicons name={q.icon} size={20} color="#000000" />
            </View>
            <Text style={s.quickLabel}>{q.label}</Text>
            <Text style={s.quickDetail}>{q.detail}</Text>
            <Ionicons name="chevron-forward" size={16} color="#1E8E3E" style={s.quickChevron} />
          </TouchableOpacity>
        ))}
      </View>

      <SupportCard style={ACCOUNT_CARD_STYLE}>
        <SupportHeading eyebrow="GET ANSWERS" title="Help & Support" lato />
        <SupportItem tone="plain" icon="headset-outline" title="FAQ" detail="Find answers to common questions" onPress={() => goTo('/faq')} />
        <SupportItem tone="plain" icon="person-outline" title="Contact us" detail="Send a message and track it easily" onPress={() => goTo('/contact')} />
        <SupportItem tone="plain" icon="pulse-outline" title="Status dashboard" detail="Follow the progress of your requests" onPress={() => goTo('/manage/support-requests')} last />
      </SupportCard>

      <SupportCard style={ACCOUNT_CARD_STYLE}>
        <SupportHeading eyebrow="GOOD TO KNOW" title="About LemonTrip" lato />
        <SupportItem tone="plain" icon="information-circle-outline" title="About us" detail="Learn more about LemonTrip" onPress={() => goTo('/manage/about')} />
        <SupportItem tone="plain" icon="document-text-outline" title="Terms & conditions" detail="Read our terms of service" onPress={() => goTo('/terms')} />
        <SupportItem tone="plain" icon="shield-checkmark-outline" title="Privacy policy" detail="How we protect your data" onPress={() => goTo('/privacy')} last />
      </SupportCard>

      <SupportCard style={ACCOUNT_CARD_STYLE}>
        <SupportHeading eyebrow="REACH US DIRECTLY" title="Prefer a quick chat?" lato />
        <Text style={s.reachSub}>Get in touch with our support team.</Text>
        <View style={s.channels}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Email support" onPress={() => openExternal(`mailto:${supportContact.email}`)} style={s.channel}>
            <Ionicons name="mail-outline" size={18} color="#000000" />
            <Text style={s.channelText}>Email</Text>
            <Ionicons name="chevron-forward" size={16} color="#1E8E3E" />
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="WhatsApp support" onPress={() => openExternal(supportContact.whatsapp)} style={s.channel}>
            <Ionicons name="logo-whatsapp" size={18} color="#000000" />
            <Text style={s.channelText}>WhatsApp</Text>
            <Ionicons name="chevron-forward" size={16} color="#1E8E3E" />
          </TouchableOpacity>
        </View>
        <View style={s.emailRow}>
          <Ionicons name="mail-outline" size={14} color="#000000" />
          <Text style={s.email} selectable>{supportContact.email}</Text>
        </View>
      </SupportCard>
    </SupportPage>
  );
}

const s = StyleSheet.create({
  quick: { flexDirection: 'row', gap: 10, marginHorizontal: Ui.space.page, marginBottom: 14 },
  quickItem: { ...Ui.card, flex: 1, padding: 12, minHeight: 120, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  quickIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent', marginBottom: 8 },
  quickLabel: { fontFamily: INTER.bold, fontSize: TextSize.body, color: Colors.textDark },
  quickDetail: { fontFamily: INTER.regular, fontSize: TextSize.caption, color: Colors.textLight, marginTop: 2, paddingRight: 14 },
  quickChevron: { position: 'absolute', right: 10, top: 14 },
  reachSub: { fontFamily: INTER.regular, fontSize: TextSize.caption, color: Colors.textLight, marginTop: -6, marginBottom: 12 },
  emailRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 10 },
  channels: { flexDirection: 'row', gap: 10 },
  channel: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: '#FFFFFF' },
  channelText: { fontFamily: INTER.extrabold, fontSize: TextSize.body, color: '#000000' },
  email: { fontFamily: INTER.regular, fontSize: TextSize.caption, color: Colors.textLight, textAlign: 'center' },
});