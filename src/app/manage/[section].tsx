import { translate, useAppLanguage } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { AppScreen } from '@/components/AppScreen';
import { EditProfileScreen } from '@/components/account/EditProfileScreen';
import { NotificationSettingsScreen, NotificationsScreen } from '@/components/account/NotificationScreens';
import { PersonalInformationScreen } from '@/components/account/PersonalInformationScreen';
import { SupportButton, SupportCard, SupportField, SupportHeading, SupportItem, SupportNotice, SupportPage, goTo } from '@/components/support/SupportKit';
import { Colors } from '@/constants/colors';
import { travelServices } from '@/constants/navigation';
import { Ui } from '@/constants/theme';
import { useAccountBookings } from '@/utils/accountBookings';
import { useAuth } from '@/utils/authStore';
import { loadProfile, updateProfile } from '@/utils/featureApi';
import { patchUser } from '@/utils/authStore';
import { isSearch, isTraveller, usePersonalItems, type SavedTraveller } from '@/utils/personalStore';
import { usePreferences } from '@/utils/preferencesStore';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Switch, View, Image } from 'react-native';

type IconName = ComponentProps<typeof Ionicons>['name'];
type Note = { text: string; tone: 'good' | 'error' } | null;

const promos: Record<string, { title: string; text: string }> = { travellers: { title: 'Travelling with someone?', text: 'Save traveller details once and book faster.' }, about: { title: 'About LemonTrip', text: 'Travel smarter. Travel better.' }, 'saved-searches': { title: 'Pick up where you left off', text: 'Your saved searches are always one tap away.' }, default: { title: 'Made for the way you travel', text: 'Manage your LemonTrip account in one place.' } };
const titles: Record<string, string> = { travellers: 'Saved travellers', 'saved-searches': 'Saved searches', 'recent-searches': 'Recent searches', notifications: 'Notifications', 'notification-settings': 'Notification settings', security: 'Security', language: 'Language', currency: 'Currency', 'edit-profile': 'Edit profile', 'personal-information': 'Personal information', about: 'About LemonTrip', search: 'Find your next journey', 'account-setup': 'Complete your profile', 'reset-password': 'Reset password', 'otp-verification': 'Verify your phone' };
const ACCOUNT_CARD_STYLE = { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong };

const updateLabels = {
  bookings: { title: 'Booking updates', detail: 'Changes to your trips', icon: 'calendar-outline' },
  offers: { title: 'Offers and inspiration', detail: 'Handpicked deals and ideas', icon: 'pricetag-outline' },
  emails: { title: 'Email updates', detail: 'News and account messages', icon: 'mail-outline' },
} as const;

export default function ManageScreen() {
  useAppLanguage();
  const { section } = useLocalSearchParams<{ section: string }>();
  const user = useAuth();
  const accountBookings = useAccountBookings(section === 'notifications');
  const bookings = accountBookings.bookings;
  const travellerStore = usePersonalItems('travellers', isTraveller);
  const searchStore = usePersonalItems('saved-searches', isSearch);
  const recentStore = usePersonalItems('recent-searches', isSearch);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [note, setNote] = useState<Note>(null);
  const [query, setQuery] = useState('');
  const [pf, setPf] = useState({ first: '', last: '' });
  const preferences = usePreferences();
  const { language, currency } = preferences.value;
  const updates = { bookings: preferences.value.bookings, offers: preferences.value.offers, emails: preferences.value.emails };

  const saveTraveller = async () => {
    if (!firstName.trim() || !lastName.trim()) { setNote({ text: 'Add both names as shown on the traveller’s identity document.', tone: 'error' }); return; }
    const item: SavedTraveller = { id: editing ?? `traveller-${Date.now()}`, firstName: firstName.trim(), lastName: lastName.trim() };
    const next = editing ? travellerStore.items.map((old) => (old.id === editing ? item : old)) : [...travellerStore.items, item];
    if (await travellerStore.save(next)) { setFirstName(''); setLastName(''); setEditing(null); setNote({ text: 'Traveller saved on this device.', tone: 'good' }); }
  };

  useEffect(() => {
    if (section !== 'edit-profile' && section !== 'account-setup') return;
    if (!user) return;
    let active = true;
    void loadProfile().then((data) => { if (active) setPf({ first: data.firstName, last: data.lastName ?? '' }); }).catch((cause) => { if (active) setNote({ text: cause instanceof Error ? cause.message : 'Profile unavailable.', tone: 'error' }); });
    return () => { active = false; };
  }, [section, user?.id]);

  const saveProfile = async () => {
    if (!pf.first.trim()) { setNote({ text: 'Enter your first name.', tone: 'error' }); return; }
    try {
      const saved = await updateProfile({ firstName: pf.first.trim(), lastName: pf.last.trim() || null });
      patchUser({ name: saved.name });
      setNote({ text: 'Your profile has been updated.', tone: 'good' });
    } catch (cause) {
      setNote({ text: cause instanceof Error ? cause.message : 'Profile updates are unavailable.', tone: 'error' });
    }
  };
  const searches = section === 'recent-searches' ? recentStore : searchStore;
  const visibleServices = travelServices.filter((service) => `${service.title} ${service.description} ${translate(service.title)} ${translate(service.description)}`.toLowerCase().includes(query.toLowerCase()));
  const optionList = section === 'language' ? ['English', 'Hindi'] : ['INR', 'USD', 'EUR', 'GBP', 'AED', 'AUD', 'CAD', 'CHF', 'CNY', 'HKD', 'IDR', 'JPY', 'MYR', 'NZD', 'SAR', 'SGD', 'THB', 'TRY', 'ZAR'];
  const selectedOption = section === 'language' ? language : currency;

  let content: ReactNode;
  if (section === 'travellers') {
    content = (
      <>
        <SupportCard style={ACCOUNT_CARD_STYLE}>
          <SupportHeading eyebrow={editing ? 'EDITING' : 'NEW TRAVELLER'} title={editing ? 'Edit traveller' : 'Add a traveller'} lato />
          <Text style={s.body}>Save names on this device for easier booking. Use the name on the traveller’s identity document.</Text>
          <View style={s.gap} />
          <SupportField label="First name" placeholder="First name" value={firstName} onChangeText={setFirstName} autoCapitalize="words" />
          <SupportField label="Last name" placeholder="Last name" value={lastName} onChangeText={setLastName} autoCapitalize="words" />
          <SupportButton label={editing ? 'Save changes' : 'Save traveller'} icon="checkmark" variant="dark" lato onPress={() => void saveTraveller()} />
          {editing ? <><View style={s.gap} /><SupportButton variant="outline" lato label="Cancel" onPress={() => { setEditing(null); setFirstName(''); setLastName(''); }} /></> : null}
        </SupportCard>
        {travellerStore.items.length ? (
          <SupportCard style={ACCOUNT_CARD_STYLE}>
            <SupportHeading eyebrow="ON THIS DEVICE" title="Saved travellers" lato />
            {travellerStore.items.map((item, index) => (
              <SupportItem tone="plain"
                key={item.id}
                icon="person-outline"
                title={`${item.firstName} ${item.lastName}`}
                detail="Tap to edit"
                last={index === travellerStore.items.length - 1}
                onPress={() => { setEditing(item.id); setFirstName(item.firstName); setLastName(item.lastName); setNote(null); }}
                trailing={<TouchableOpacity accessibilityRole="button" accessibilityLabel={`Remove ${item.firstName} ${item.lastName}`} hitSlop={8} onPress={() => void travellerStore.save(travellerStore.items.filter((old) => old.id !== item.id))} style={s.iconButton}><Ionicons name="trash-outline" size={17} color={Colors.error} /></TouchableOpacity>}
              />
            ))}
          </SupportCard>
        ) : null}
        {travellerStore.error ? <SupportNotice tone="error">{travellerStore.error}</SupportNotice> : null}
      </>
    );
  } else if (section === 'saved-searches' || section === 'recent-searches') {
    content = searches.items.length ? (
      <>
        {searches.items.map((item) => (
          <SupportCard key={item.id}>
            <SupportHeading eyebrow={item.service.toUpperCase()} title={item.label} />
            <SupportButton label="Search again" icon="search-outline" variant="dark" onPress={() => { const service = travelServices.find((service) => service.shortTitle.toLowerCase() === item.service.toLowerCase()); if (service) router.push({ pathname: typeof service.route === 'string' ? service.route as '/(tabs)/explore/flights' : '/services', params: item.service.toLowerCase() === 'flights' ? { search: item.query } : { query: item.query } }); }} />
            <View style={s.buttonRow}>
              {section === 'recent-searches' ? <View style={s.flex}><SupportButton variant="soft" label="Save search" onPress={() => void searchStore.save([item, ...searchStore.items.filter((old) => old.query !== item.query)])} /></View> : null}
              <View style={s.flex}><SupportButton variant="outline" label="Remove" onPress={() => void searches.save(searches.items.filter((old) => old.id !== item.id))} /></View>
            </View>
          </SupportCard>
        ))}
      </>
    ) : (
      <EmptyCard icon="search-outline" title={section === 'recent-searches' ? 'No recent searches yet' : 'No saved searches yet'} copy="Your recent searches can be saved and repeated from this device." action="Search travel services" onPress={() => goTo('/manage/search')} />
    );
  } else if (section === 'search') {
    content = (
      <>
        <SupportCard>
          <SupportHeading eyebrow="START HERE" title="What are you planning?" />
          <SupportField label="Search" placeholder="Flights, hotels, rail, holidays…" value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} />
        </SupportCard>
        <SupportCard>
          <SupportHeading eyebrow="TRAVEL SERVICES" title="Choose a service" />
          {visibleServices.map((service, index) => (
            <SupportItem tone="mint" key={service.title} icon={service.icon} title={service.title} detail={service.description} last={index === visibleServices.length - 1} onPress={() => router.push(service.route)} />
          ))}
          {!visibleServices.length ? <Text style={s.body}>No matching service. Try another search.</Text> : null}
        </SupportCard>
        <SupportCard>
          <SupportItem tone="mint" icon="bookmark-outline" title="Saved searches" detail="Repeat a search in one tap" onPress={() => goTo('/manage/saved-searches')} last />
        </SupportCard>
      </>
    );
  } else if (section === 'notifications') {
    content = (
      <>
        <SupportCard>
          <SupportItem tone="mint" icon="options-outline" title="Notification settings" detail="Choose which updates you receive" onPress={() => goTo('/manage/notification-settings')} last />
        </SupportCard>
        {bookings.length ? (
          <SupportCard>
            <SupportHeading eyebrow="YOUR TRIPS" title="Trip updates" />
            {bookings.map((booking, index) => (
              <SupportItem tone="mint" key={booking.id} icon="airplane-outline" title={booking.itemName} detail={`${booking.status ?? 'Booking update'} · ${booking.tripDate ?? booking.bookedAt}`} last={index === bookings.length - 1} onPress={() => router.push({ pathname: '/booking/[id]', params: { id: booking.id } })} />
            ))}
          </SupportCard>
        ) : (
          <EmptyCard icon="notifications-outline" title={accountBookings.loading ? 'Loading trip updates…' : 'You’re all caught up'} copy={accountBookings.error || 'Trip updates will appear here as your bookings progress.'} />
        )}
      </>
    );
  } else if (section === 'notification-settings') {
    content = (
      <>
        <SupportCard>
          <SupportHeading eyebrow="STAY INFORMED" title="Choose your updates" />
          {(Object.keys(updates) as (keyof typeof updates)[]).map((key, index, all) => (
            <SupportItem tone="mint"
              key={key}
              icon={updateLabels[key].icon}
              title={updateLabels[key].title}
              detail={updateLabels[key].detail}
              last={index === all.length - 1}
              onPress={() => void preferences.update({ [key]: !updates[key] })}
              trailing={<Switch accessibilityLabel={`${updateLabels[key].title}`} value={updates[key]} onValueChange={(value) => void preferences.update({ [key]: value })} trackColor={{ false: Colors.borderStrong, true: Colors.secondary }} thumbColor={updates[key] ? Colors.accent : Colors.white} />}
            />
          ))}
        </SupportCard>
        <SupportNotice icon="information-circle-outline">Your preferences are saved on this device. Delivery settings can be applied when account notifications are connected.</SupportNotice>
      </>
    );
  } else if (section === 'language' || section === 'currency') {
    content = (
      <>
        <SupportCard style={ACCOUNT_CARD_STYLE}>
          <SupportHeading eyebrow="PERSONALISE" title={section === 'language' ? 'Display language' : 'Preferred currency'} lato />
          {optionList.map((option, index) => {
            const selected = option === selectedOption;
            return (
              <SupportItem tone="plain"
                key={option}
                icon={section === 'language' ? 'language-outline' : 'cash-outline'}
                title={option}
                last={index === optionList.length - 1}
                onPress={() => void preferences.update(section === 'language' ? { language: option } : { currency: option })}
                trailing={<Ionicons name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={selected ? '#1E8E3E' : Colors.borderStrong} />}
              />
            );
          })}
        </SupportCard>
        <SupportNotice icon="information-circle-outline" neutral>{section === 'language' ? 'Choose the language for app menus, forms and messages.' : 'Converted amounts use Frankfurter daily reference rates and are estimates only. The provider currency remains the amount used for checkout.'}</SupportNotice>
      </>
    );
  } else if (section === 'edit-profile' || section === 'account-setup') {
    content = (
      <>
        <SupportCard>
          <SupportHeading eyebrow="YOUR PROFILE" title="Your details" />
          <SupportField label="First name" value={pf.first} onChangeText={(value) => setPf((current) => ({ ...current, first: value }))} autoCapitalize="words" autoCorrect={false} />
          <SupportField label="Last name" value={pf.last} onChangeText={(value) => setPf((current) => ({ ...current, last: value }))} autoCapitalize="words" autoCorrect={false} />
          <SupportButton label="Save profile" icon="checkmark" disabled={!user} onPress={() => void saveProfile()} />
        </SupportCard>
        <SupportCard>
          <SupportHeading eyebrow="CONTACT DETAILS" title="Email and phone" />
          <InfoRow icon="mail-outline" label="EMAIL" value={user?.email ?? 'Not added'} />
          <InfoRow icon="call-outline" label="PHONE" value={user?.phone ?? 'Not added'} last />
        </SupportCard>
        <SupportNotice icon="shield-checkmark-outline">{!user ? 'Sign in to manage your account.' : 'Email and phone are used for booking updates. To change them, contact support so we can verify the change.'}</SupportNotice>
        <SupportCard>
          <SupportItem tone="mint" icon="key-outline" title="Change password" detail="Update your sign-in password" onPress={() => goTo('/change-password')} />
          <SupportItem tone="mint" icon="headset-outline" title="Account support" detail="Need help changing your details?" onPress={() => goTo('/contact')} last />
        </SupportCard>
      </>
    );  } else if (section === 'personal-information') {
    content = (
      <SupportCard>
        <SupportHeading eyebrow="YOUR PROFILE" title="Your account" />
        <InfoRow icon="person-outline" label="NAME" value={user?.name ?? 'Guest'} />
        <InfoRow icon="mail-outline" label="EMAIL" value={user?.email ?? 'Not added'} />
        <InfoRow icon="call-outline" label="PHONE" value={user?.phone ?? 'Not added'} />
        <InfoRow icon="checkmark-circle-outline" label="EMAIL VERIFIED" value={user?.emailVerified ? 'Yes' : 'No'} last />
        <View style={s.gap} />
        <SupportButton label={user ? 'Edit profile' : 'Sign in'} icon="arrow-forward" onPress={() => router.push((user ? '/manage/edit-profile' : '/login') as Href)} />
      </SupportCard>
    );
  } else if (section === 'security' || section === 'reset-password' || section === 'otp-verification') {
    content = (
      <>
        <SupportCard style={ACCOUNT_CARD_STYLE}>
          <SupportHeading eyebrow="PROTECT" title="Keep your account close" lato />
          <SupportItem tone="plain" icon="phone-portrait-outline" title="Phone verification / OTP sign-in" detail="Sign in with a one-time SMS code" onPress={() => router.push({ pathname: '/login', params: { mode: 'phone' } })} />
          <SupportItem tone="plain" icon="key-outline" title="Password recovery" detail="Help accessing your account" onPress={() => goTo('/forgot-password')} />
          <SupportItem tone="plain" icon="shield-checkmark-outline" title="Privacy policy" onPress={() => goTo('/privacy')} last />
        </SupportCard>
        <SupportNotice icon="shield-checkmark-outline" neutral>Your authentication and verification use the existing LemonTrip account service. Never share an OTP.</SupportNotice>
      </>
    );
  } else if (section === 'about') {
    content = (
      <>
        <View style={[s.hero, { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong }]}>
          <View style={[s.heroIcon, { backgroundColor: 'transparent', borderWidth: 1, borderColor: Colors.borderStrong }]}><Ionicons name="compass-outline" size={30} color="#000000" /></View>
          <Text style={[s.heroTitle, { color: '#000000' }]} numberOfLines={1} adjustsFontSizeToFit>Travel smarter. Travel better.</Text>
          <Text style={[s.heroText, { color: Colors.textDark }]}>LemonTrip brings flights, hotels, buses, trains, holiday packages, and visa assistance together in one clear travel experience.</Text>
          <Text style={[s.heroText, { color: Colors.textDark, marginTop: 8 }]}>Thoughtful escapes, transparent information, and support before and during your journey.</Text>
        </View>
        <SupportCard style={ACCOUNT_CARD_STYLE}>
          <SupportHeading eyebrow="GOOD TO KNOW" title="More about LemonTrip" lato />
          <SupportItem tone="plain" icon="compass-outline" title="Explore travel services" detail="Flights, hotels, buses, trains and more" onPress={() => goTo('/services')} />
          <SupportItem tone="plain" icon="headset-outline" title="Contact LemonTrip" detail="Get in touch with our team" onPress={() => goTo('/contact')} />
          <SupportItem tone="plain" icon="document-text-outline" title="Terms & conditions" detail="Read our terms, policies and guidelines" onPress={() => goTo('/terms')} last />
        </SupportCard>
      </>
    );
  } else {
    content = <EmptyCard icon="chatbubbles-outline" title="Your support conversations" copy="Verified support requests will appear here when support tracking is available. Contact our team for help with an existing request." action="Contact support" onPress={() => goTo('/contact')} />;
  }

  if (section === 'saved-searches') {
    const hasItems = searches.items.length > 0;
    return (
      <AppScreen edges={['top']} headerTone="light">
        <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#FFFFFF' }}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile' as never))} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="arrow-back" size={24} color="#1E8E3E" />
            </TouchableOpacity>
            <Text accessibilityRole="header" style={{ flex: 1, textAlign: 'center', fontFamily: 'Lato-Bold', fontSize: 16, color: '#000000' }}>Saved Searches</Text>
            <View style={{ width: 40, height: 40 }} />
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
            {hasItems ? content : (
              <View style={{ marginHorizontal: 24, marginTop: 70, alignItems: 'center', padding: 22, borderRadius: 24, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.border }}>
                <Image source={require('../../../assets/images/Green Travel Search Illustration.png')} style={{ width: 240, height: 170 }} resizeMode="contain" />
                <Text style={{ fontFamily: 'Lato-Black', fontSize: 16, color: '#000000', marginTop: 14, textAlign: 'center' }}>No saved searches yet</Text>
                <Text style={{ fontFamily: 'Lato-Regular', fontSize: 12, lineHeight: 18, color: Colors.textLight, marginTop: 6, marginBottom: 18, textAlign: 'center' }}>Your recent searches can be saved and repeated from this device.</Text>
                <TouchableOpacity accessibilityRole="button" onPress={() => goTo('/manage/search')} style={{ alignSelf: 'stretch', minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, backgroundColor: '#103D30' }}>
                  <Text style={{ fontFamily: 'Lato-Bold', fontSize: 13, color: '#FFFFFF' }}>Search travel services</Text>
                  <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </AppScreen>
    );
  }
  if (section === 'personal-information') return <PersonalInformationScreen />;
  if (section === 'notifications') return <NotificationsScreen bookings={bookings} loading={accountBookings.loading} error={accountBookings.error} />;
  if (section === 'notification-settings') return <NotificationSettingsScreen updates={updates} onChange={(key, value) => void preferences.update({ [key]: value })} error={preferences.error} />;
  if (section === 'edit-profile' || section === 'account-setup') {
    return <EditProfileScreen title={titles[section]} first={pf.first} last={pf.last} onChangeFirst={(value) => setPf((current) => ({ ...current, first: value }))} onChangeLast={(value) => setPf((current) => ({ ...current, last: value }))} onSave={saveProfile} note={note} />;
  }

  return (
    <SupportPage promo={promos[section] ?? promos.default} title={titles[section] ?? 'Your account'} subtitle="Made for the way you travel." eyebrow={section === 'about' ? 'LEMONTRIP / ABOUT' : 'LEMONTRIP / ACCOUNT'} accountStyle={section === 'security' || section === 'language' || section === 'currency' || section === 'about' || section === 'travellers'} hero={{ image: require('../../../assets/images/Tropical Travel Essentials in Green.png'), topTitle: titles[section] ?? 'Your account', onSettings: () => goTo('/settings') }}>
      {content}
      {note ? <SupportNotice tone={note.tone}>{note.text}</SupportNotice> : null}
      {preferences.error ? <SupportNotice tone="error">{preferences.error}</SupportNotice> : null}
    </SupportPage>
  );
}

function EmptyCard({ icon, title, copy, action, onPress }: { icon: IconName; title: string; copy: string; action?: string; onPress?: () => void }) {
  return (
    <SupportCard style={s.empty}>
      <View style={s.emptyIcon}><Ionicons name={icon} size={30} color={Colors.white} /></View>
      <Text style={s.emptyTitle}>{title}</Text>
      <Text style={[s.body, s.center]}>{copy}</Text>
      {action && onPress ? <View style={s.emptyAction}><SupportButton label={action} icon="arrow-forward" variant="dark" onPress={onPress} /></View> : null}
    </SupportCard>
  );
}

function InfoRow({ icon, label, value, last = false }: { icon: IconName; label: string; value: string; last?: boolean }) {
  return (
    <View style={[s.info, !last && s.infoDivider]}>
      <View style={s.infoIcon}><Ionicons name={icon} size={18} color={Colors.primary} /></View>
      <View style={s.flex}>
        <Text style={s.infoLabel}>{label}</Text>
        <Text selectable style={s.infoValue} numberOfLines={1}>{value}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  gap: { height: 12 },
  body: { fontFamily: 'Lato-Regular', fontSize: 13, lineHeight: 20, color: Colors.textLight },
  center: { textAlign: 'center' },
  buttonRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  iconButton: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.errorSoft },
  info: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  infoDivider: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  infoIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.accentSoft },
  infoLabel: { ...Ui.eyebrow, color: Colors.textLight, marginBottom: 2 },
  infoValue: { fontFamily: 'Lato-Black', fontSize: 15, color: Colors.textDark },
  empty: { alignItems: 'center', paddingVertical: 24 },
  emptyIcon: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#103D30', marginBottom: 12 },
  emptyTitle: { fontFamily: 'Lato-Black', fontSize: 18, color: Colors.textDark, marginBottom: 6, textAlign: 'center' },
  emptyAction: { alignSelf: 'stretch', marginTop: 16 },
  hero: { overflow: 'hidden', alignItems: 'center', marginHorizontal: Ui.space.page, marginBottom: 12, paddingVertical: 16, paddingHorizontal: 18, borderRadius: Ui.radius.card, backgroundColor: Colors.successSoft },
  heroIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface },
  heroTitle: { fontFamily: 'Lato-Bold', fontSize: 18, color: Colors.primaryDark, marginTop: 10, textAlign: 'center' },
  heroText: { fontFamily: 'Lato-Regular', fontSize: 14, lineHeight: 20, color: Colors.textDark, marginTop: 6, textAlign: 'center' },
});

export function generateStaticParams() { return Object.keys(titles).map((section) => ({ section })); }