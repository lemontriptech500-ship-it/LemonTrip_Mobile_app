import { useAppLanguage } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { SupportButton, SupportCard, SupportHeading, SupportPage, goBackOr } from '@/components/support/SupportKit';
import { Text } from '@/components/ui/Text';
import { Colors } from '@/constants/colors';
import { Ui } from '@/constants/theme';
import { getAccessToken, useAuth } from '@/utils/authStore';
import { getSupportRequest, listSupportRequests, type SupportRequest, type SupportUpdate } from '@/utils/supportApi';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

const statusColors = { new: Colors.textLight, open: '#997500', in_progress: '#087EA4', closed: Colors.success };
const statusLabels = { new: 'NEW', open: 'OPEN', in_progress: 'IN PROGRESS', closed: 'CLOSED' };
const ACCOUNT_CARD_STYLE = { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong };

export default function SupportRequestsScreen() {
  useAppLanguage();
  const user = useAuth();
  const token = user ? getAccessToken() : null;
  const [result, setResult] = useState<{ actor: string; items: SupportRequest[]; error: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState('');
  const [detail, setDetail] = useState<{ request: SupportRequest; updates: SupportUpdate[] } | null>(null);
  const [detailError, setDetailError] = useState('');
  const generation = useRef(0);
  const detailGeneration = useRef(0);

  const load = useCallback(async () => {
    const attempt = ++generation.current;
    if (!user || !token) return;
    setLoading(true);
    try {
      const items = await listSupportRequests(token);
      if (generation.current === attempt) setResult({ actor: user.id, items, error: '' });
    } catch (error) {
      if (generation.current === attempt) setResult({ actor: user.id, items: [], error: error instanceof Error ? error.message : 'Could not load requests.' });
    } finally {
      if (generation.current === attempt) setLoading(false);
    }
  }, [token, user]);

  useFocusEffect(useCallback(() => { void load(); return () => { generation.current += 1; detailGeneration.current += 1; }; }, [load]));

  const items = result && result.actor === user?.id ? result.items : [];
  const error = result && result.actor === user?.id ? result.error : '';

  const open = async (id: string) => {
    if (!token) return;
    const attempt = ++detailGeneration.current;
    setSelected(id); setDetail(null); setDetailError('');
    try {
      const data = await getSupportRequest(id, token);
      if (detailGeneration.current === attempt) setDetail(data);
    } catch (cause) {
      if (detailGeneration.current === attempt) setDetailError(cause instanceof Error ? cause.message : 'Could not load request.');
    }
  };

  const refresh = () => { setSelected(''); void load(); };

  return (
    <SupportPage
      title="My support requests"
      subtitle="Follow every request and its updates."
      promo={{ title: 'Your support requests', text: 'Follow the progress of every request.' }} eyebrow="LEMONTRIP / SUPPORT"
      onBack={() => goBackOr('/help')}
      hero={{ image: require('../../../assets/images/Emerald Customer Support Headset Banner.png'), topTitle: 'My support requests', onSettings: () => router.push('/settings' as never) }}
      accountStyle
      footer={<SupportButton variant="dark" label="Contact support" icon="mail-open-outline" onPress={() => router.push('/contact')} lato />}>
      {!user || !token ? (
        <SupportCard style={[ACCOUNT_CARD_STYLE, s.center]}>
          <View style={s.bigIcon}><Ionicons name="lock-closed-outline" size={28} color="#000000" /></View>
          <Text style={s.centerTitle}>Sign in to view your requests</Text>
          <Text style={[s.body, s.centerText]}>Your support conversations are linked to your LemonTrip account.</Text>
          <View style={s.fullWidth}><SupportButton variant="dark" label="Sign in" icon="arrow-forward" onPress={() => router.push('/login')} lato /></View>
        </SupportCard>
      ) : loading && !items.length ? (
        <SupportCard style={[ACCOUNT_CARD_STYLE, s.center]}>
          <ActivityIndicator accessibilityLabel="Loading support requests" color={Colors.secondary} />
          <Text style={[s.body, { marginTop: 10 }]}>Loading your requests…</Text>
        </SupportCard>
      ) : error ? (
        <SupportCard style={[ACCOUNT_CARD_STYLE, s.center]}>
          <View style={s.bigIcon}><Ionicons name="search-outline" size={36} color="#000000" /></View>
          <Text style={s.centerTitle}>Support tracking is not available yet.</Text>
          <Text style={[s.body, s.centerText]}>Please contact the team by email or WhatsApp for any assistance. We’ll be happy to help.</Text>
          <View style={s.fullWidth}><SupportButton variant="soft" label="Try again" icon="refresh-outline" onPress={() => void load()} lato /></View>
        </SupportCard>
      ) : !items.length ? (
        <SupportCard style={[ACCOUNT_CARD_STYLE, s.center]}>
          <View style={s.bigIcon}><Ionicons name="chatbubbles-outline" size={28} color="#000000" /></View>
          <Text style={s.centerTitle}>No support requests yet</Text>
          <Text style={[s.body, s.centerText]}>Requests you submit from Contact support will appear here.</Text>
        </SupportCard>
      ) : (
        <SupportCard style={ACCOUNT_CARD_STYLE}>
          <SupportHeading
            eyebrow={`${items.length} REQUEST${items.length === 1 ? '' : 'S'}`}
            title="Your requests"
            lato
            right={
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Refresh support requests" onPress={refresh} hitSlop={8} style={s.refresh}>
                {loading ? <ActivityIndicator size="small" color={Colors.primary} /> : <Ionicons name="refresh-outline" size={18} color="#000000" />}
              </TouchableOpacity>
            }
          />
          {items.map((item, index) => {
            const expanded = selected === item.id;
            const color = statusColors[item.status] ?? Colors.textLight;
            return (
              <View key={item.id} style={[s.request, index < items.length - 1 && s.divider]}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  activeOpacity={0.75}
                  style={s.requestHead}
                  onPress={() => { if (expanded) { detailGeneration.current += 1; setSelected(''); } else void open(item.id); }}>
                  <View style={s.flex}>
                    <Text style={s.topic}>{String(item.topic).toUpperCase()}</Text>
                    <Text style={s.subject} numberOfLines={2}>{item.subject}</Text>
                    <View style={s.meta}>
                      <View style={[s.badge, { backgroundColor: color }]}><Text style={s.badgeText}>{statusLabels[item.status] ?? String(item.status).toUpperCase()}</Text></View>
                      <Text style={s.count}>{item.updateCount} {item.updateCount === 1 ? 'update' : 'updates'}</Text>
                    </View>
                  </View>
                  <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color="#1E8E3E" />
                </TouchableOpacity>

                {expanded ? (
                  <View style={s.details}>
                    {detailError ? <Text accessibilityRole="alert" style={s.error}>{detailError}</Text> : !detail ? <ActivityIndicator color={Colors.secondary} /> : (
                      <>
                        <View style={s.refBox}><Text style={s.refLabel}>REFERENCE</Text><Text selectable style={s.ref}>{detail.request.id}</Text></View>
                        <Text selectable style={s.message}>{detail.request.message}</Text>
                        {detail.updates.length ? <Text style={s.updatesLabel}>UPDATES</Text> : null}
                        {detail.updates.map((update) => (
                          <View key={update.id} style={s.update}>
                            <Text selectable style={s.message}>{update.message}</Text>
                            <Text style={s.date}>{new Date(update.createdAt).toLocaleDateString()}</Text>
                          </View>
                        ))}
                      </>
                    )}
                  </View>
                ) : null}
              </View>
            );
          })}
        </SupportCard>
      )}
    </SupportPage>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  pad: { marginHorizontal: Ui.space.page },
  fullWidth: { alignSelf: 'stretch', marginTop: 16 },
  body: { fontFamily: 'Lato-Regular', fontSize: 13, lineHeight: 20, color: Colors.textLight },
  center: { alignItems: 'center', paddingVertical: 24 },
  centerTitle: { fontFamily: 'Lato-Black', fontSize: 18, color: '#000000', marginTop: 12, marginBottom: 6, textAlign: 'center' },
  centerText: { textAlign: 'center' },
  bigIcon: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' },
  refresh: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  request: { paddingVertical: 4 },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  requestHead: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  topic: { ...Ui.eyebrow, fontFamily: 'Lato-Black', color: Colors.secondary, marginBottom: 3 },
  subject: { fontFamily: 'Lato-Black', fontSize: 15, color: '#000000' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontFamily: 'Lato-Black', fontSize: 10, letterSpacing: 0.6, color: Colors.white },
  count: { fontFamily: 'Lato-Regular', fontSize: 12, color: Colors.textLight },
  details: { gap: 12, padding: 14, marginBottom: 10, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  refBox: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  refLabel: { ...Ui.eyebrow, fontFamily: 'Lato-Black', color: Colors.textLight },
  ref: { fontFamily: 'Lato-Black', fontSize: 14, color: '#000000', marginTop: 2 },
  message: { fontFamily: 'Lato-Regular', fontSize: 14, lineHeight: 22, color: Colors.textDark },
  updatesLabel: { ...Ui.eyebrow, fontFamily: 'Lato-Black', color: Colors.secondary },
  update: { paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.border },
  date: { fontFamily: 'Lato-Regular', fontSize: 11, color: Colors.textLight, marginTop: 5 },
  error: { fontFamily: 'Lato-Regular', fontSize: 13, lineHeight: 20, color: Colors.error },
});
