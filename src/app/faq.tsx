import { translate, useAppLanguage } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { SupportButton, SupportCard, SupportField, SupportHeading, SupportNotice, SupportPage, goTo } from '@/components/support/SupportKit';
import { Colors } from '@/constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState, type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

type IconName = ComponentProps<typeof Ionicons>['name'];

const answers: { title: string; detail: string; icon: IconName; answer: string }[] = [
  { title: 'General Booking', detail: 'Flights, hotels, buses and more', icon: 'settings-outline', answer: 'Open My Trips to find your booking ID, dates, payment state, and current status. Select a trip to view its details. Keep the booking reference handy when contacting support.' },
  { title: 'Payment Options', detail: 'Wallet, cards and other methods', icon: 'card-outline', answer: 'Available payment options and the final amount appear at checkout. A booking is confirmed after the payment and provider confirmation steps complete. Never share a card PIN, CVV, password, or OTP with support.' },
  { title: 'Cancellation Policy', detail: 'Changes, refunds and cancellations', icon: 'close-outline', answer: 'Cancellation options depend on the provider and fare rules shown with your booking. Open the trip to check its cancellation options. If online cancellation is unavailable, contact support with your booking reference.' },
  { title: 'Account & Login', detail: 'Profile, login issues and account help', icon: 'person-outline', answer: 'Sign in using the account options on the login screen. Use password recovery if you cannot access your account. Verified contact details help you receive booking updates.' },
  { title: 'Feedback', detail: 'Share your suggestions with us', icon: 'star-outline', answer: 'Choose Feedback in Contact Support to share your experience or suggest an improvement. Submitted requests can be viewed in My Support Requests.' },
  { title: 'Tour & Activity Details', detail: 'Day tours, activities and experiences', icon: 'briefcase-outline', answer: 'Review the itinerary, inclusions, dates, and provider terms on the package or activity page before booking. Contact support for arrangements that are not listed.' },
  { title: 'Travel Documents', detail: 'Visas, IDs and required documents', icon: 'document-text-outline', answer: 'Open My Trips and select your booking for its available travel documents. Visa application documents are available in Visa Services → My visa applications. Document requirements vary by destination and traveller.' },
];
const ACCOUNT_CARD_STYLE = { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong };

export default function FaqScreen() {
  const language = useAppLanguage();
  const [open, setOpen] = useState('');
  const [search, setSearch] = useState('');

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query ? answers.filter((item) => `${item.title} ${item.answer} ${translate(item.title)} ${translate(item.answer)}`.toLowerCase().includes(query)) : answers;
  }, [search, language]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/help' as never));

  return (
    <SupportPage
      title="FAQ"
      subtitle="Answers to the questions we hear most."
      promo={{ title: 'Frequently asked questions', text: 'Answers to the questions we hear most.' }} eyebrow="LEMONTRIP / SUPPORT"
      onBack={back}
      hero={{ image: require('../../assets/images/Green Travel Help Banner.png'), topTitle: 'FAQ', onSettings: () => goTo('/settings') }}
      accountStyle
      footer={<SupportButton variant="dark" label="Contact support" icon="mail-open-outline" onPress={() => goTo('/contact')} lato />}>
      <SupportCard style={ACCOUNT_CARD_STYLE}>
        <SupportHeading eyebrow="FIND AN ANSWER" title="Search help topics" lato />
        <SupportField
          label="Search"
          leftIcon="search-outline"
          placeholder="Try “refund”, “visa”, “login”…"
          value={search}
          onChangeText={(value) => { setSearch(value); setOpen(''); }}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={80}
        />
      </SupportCard>

      <SupportCard style={ACCOUNT_CARD_STYLE}>
        <SupportHeading eyebrow="FREQUENTLY ASKED" title="Common questions" lato />
        {visible.map((item, index) => {
          const expanded = open === item.title;
          const last = index === visible.length - 1;
          return (
            <View key={item.title} style={[s.item, last && s.itemLast]}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={item.title}
                accessibilityState={{ expanded }}
                activeOpacity={0.8}
                style={s.row}
                onPress={() => setOpen(expanded ? '' : item.title)}>
                <View style={s.icon}>
                  <Ionicons name={item.icon} size={19} color="#000000" />
                </View>
                <View style={s.flex}><Text style={s.title}>{item.title}</Text><Text style={s.detail}>{item.detail}</Text></View>
                <Ionicons name={expanded ? 'chevron-down' : 'chevron-forward'} size={16} color="#1E8E3E" />
              </TouchableOpacity>
              {expanded ? <Text style={s.answer}>{item.answer}</Text> : null}
            </View>
          );
        })}
        {!visible.length ? (
          <SupportNotice icon="search-outline">No matching topics. Try another search or contact support.</SupportNotice>
        ) : null}
      </SupportCard>
    </SupportPage>
  );
}

const s = StyleSheet.create({
  item: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  itemLast: { borderBottomWidth: 0 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  flex: { flex: 1, minWidth: 0 },
  detail: { fontFamily: 'Inter-Regular', fontSize: 12, color: Colors.textLight, marginTop: 2 },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' },
  title: { fontFamily: 'Inter-Bold', fontSize: 14, color: Colors.textDark },
  answer: { fontFamily: 'Inter-Regular', fontSize: 13, lineHeight: 20, color: Colors.textLight, paddingLeft: 50, paddingBottom: 14, paddingRight: 4 },
});
