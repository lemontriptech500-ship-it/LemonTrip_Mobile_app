import { useAppLanguage } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { InfoBanner } from '@/components/account/InfoBanner';
// Same slightly smaller type scale as Explore.
const TextSize = { micro: 10, caption: 11, body: 13, bodyLarge: 14, title: 16, heading: 18, displaySmall: 20, display: 24 } as const;
import { Text } from '@/components/ui/Text';
import { Colors } from '@/constants/colors';
import { getAccessToken, useAuth } from '@/utils/authStore';
import { getVisaApplications, openVisaApplicationDocument, type VisaApplication } from '@/utils/visaService';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, View } from 'react-native';
import { AppScreen as SafeAreaView } from '@/components/AppScreen';

const INTER = { regular: 'Lato-Regular', semibold: 'Lato-Bold', bold: 'Lato-Bold', extrabold: 'Lato-Black' } as const;
const GREEN = '#103D30';
const documentLabels = { passportFront: 'Passport Front', passportBack: 'Passport Back', applicantPhoto: 'Applicant Photo' } as const;

export default function VisaApplicationsScreen() {
  useAppLanguage();
  const insets = useSafeAreaInsets();
  const user = useAuth();
  const [items, setItems] = useState<VisaApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');
  const [opening, setOpening] = useState('');
  const [expanded, setExpanded] = useState('');

  const load = useCallback(async () => {
    const token = getAccessToken();
    if (!user || !token) { setLoading(false); setError('Sign in to view your visa applications.'); return; }
    setLoading(true); setError('');
    try { const result = await getVisaApplications(token); setItems(result.items); setHasMore(result.pagination.hasMore); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Visa applications could not be loaded.'); }
    finally { setLoading(false); }
  }, [user]);

  const loadMore = async () => {
    const token = getAccessToken();
    if (!token || loadingMore) return;
    setLoadingMore(true);
    try { const result = await getVisaApplications(token, items.length); setItems((current) => [...current, ...result.items]); setHasMore(result.pagination.hasMore); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'More applications could not be loaded.'); }
    finally { setLoadingMore(false); }
  };

  useEffect(() => { const task = setTimeout(() => void load(), 0); return () => clearTimeout(task); }, [load]);

  const openDocument = async (application: VisaApplication, key: keyof VisaApplication['documents']) => {
    const token = getAccessToken();
    if (!token) { setError('Your session expired. Sign in again to open documents.'); return; }
    setOpening(`${application.id}:${key}`); setError('');
    try { await openVisaApplicationDocument(application.id, key, token); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'The document could not be opened.'); }
    finally { setOpening(''); }
  };

  return (
    <SafeAreaView headerTone="light" style={styles.safe} edges={['top']}>
      <View pointerEvents="none" style={[styles.art, { bottom: Math.max(insets.bottom, 48) + 56 }]}><Image source={require('../../../../../assets/images/Green Wallet and Travel Finance Icons.png')} resizeMode="contain" style={styles.artImg} /></View>
      <View style={styles.topBar}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/explore/visa'))} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={GREEN} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Visa Applications</Text>
        <View style={styles.backBtn} />
      </View>
      <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <InfoBanner flush white title="Your visa applications" text="View your requests, documents and latest updates." />
          {/* Banner hidden (commented, not deleted)
          <View style={styles.banner}>
            <Image source={require('../../../../../assets/images/Visa Travel Documents in Green Landscape.png')} resizeMode="cover" style={styles.bannerImg} />
            <View style={styles.bannerCopy}>
              <Text style={styles.bannerEyebrow}>VISA SERVICES</Text>
              <Text style={styles.bannerTitle} numberOfLines={2}>Your visa applications</Text>
              <Text style={styles.bannerSub} numberOfLines={2}>View your requests, documents, and latest updates.</Text>
            </View>
          </View>
          */}

          {loading ? <ActivityIndicator accessibilityLabel="Loading visa applications" color={GREEN} style={styles.loader} /> : null}
          {!loading && !user ? <View style={styles.empty}><Ionicons name="lock-closed-outline" size={28} color={GREEN} /><Text style={styles.emptyTitle}>Sign in required</Text><Text style={styles.copy}>{error}</Text><TouchableOpacity style={styles.button} onPress={() => router.push('/login')}><Text style={styles.buttonText}>Sign in</Text></TouchableOpacity></View> : null}
          {!loading && user && error ? <View style={styles.empty}><Text style={styles.copy}>{error}</Text><TouchableOpacity style={styles.button} onPress={() => void load()}><Text style={styles.buttonText}>Try again</Text></TouchableOpacity></View> : null}
          {!loading && user && !error && items.length === 0 ? <View style={styles.empty}><Ionicons name="document-text-outline" size={28} color={GREEN} /><Text style={styles.emptyTitle}>No visa applications yet</Text><Text style={styles.copy}>Submitted applications will appear here.</Text><TouchableOpacity style={styles.button} onPress={() => router.push('/(tabs)/explore/visa')}><Text style={styles.buttonText}>Browse visa services</Text></TouchableOpacity></View> : null}

          {!loading && !error ? items.map((item) => {
            const open = expanded === item.id;
            return (
              <TouchableOpacity key={item.id} accessibilityRole="button" accessibilityLabel={"Application details " + item.country} activeOpacity={0.9} style={styles.card} onPress={() => router.push({ pathname: '/visa-application/[id]', params: { id: item.id, view: 'details' } })}>
                <View style={styles.row}>
                  <View style={styles.tag}><Text style={styles.tagText}>{item.status}</Text></View>
                  <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}</Text>
                </View>
                <Text style={styles.country}>{item.country}</Text>
                <Text style={styles.visaType}>{item.visaType}</Text>
                <Text style={styles.reference}>Reference: {item.referenceId}</Text>
                <View style={styles.docRow}>
                  {(Object.keys(documentLabels) as (keyof typeof documentLabels)[]).map((key, i) => (
                    <TouchableOpacity key={key} accessibilityRole="button" accessibilityLabel={`Open ${documentLabels[key]}`} disabled={!item.documents[key] || Boolean(opening)} style={[styles.docItem, i > 0 && styles.docSep]} onPress={() => void openDocument(item, key)}>
                      {opening === `${item.id}:${key}` ? <ActivityIndicator size="small" color={GREEN} /> : <Ionicons name="document-text-outline" size={22} color="#1E8E3E" />}
                      <Text style={styles.docText}>{documentLabels[key]}</Text>
                      <Ionicons name="chevron-forward" size={18} color="#1E8E3E" />
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity accessibilityRole="button" style={styles.trackRow} onPress={() => router.push({ pathname: '/visa-application/[id]', params: { id: item.id, view: 'tracking' } })}>
                  <Text style={styles.trackText}>Track Status</Text>
                  <Ionicons name="chevron-forward" size={22} color="#1E8E3E" />
                </TouchableOpacity>
              </TouchableOpacity>
            );
          }) : null}

          {!loading && !error && hasMore ? <TouchableOpacity accessibilityRole="button" disabled={loadingMore} style={styles.button} onPress={() => void loadMore()}>{loadingMore ? <ActivityIndicator size="small" color={Colors.white} /> : <Text style={styles.buttonText}>Load more applications</Text>}</TouchableOpacity> : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#FFFFFF' },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  topTitle: { flex: 1, textAlign: 'center', fontFamily: INTER.bold, fontSize: TextSize.title, color: '#000000' },
  gear: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.successSoft },
  page: { paddingBottom: 32 },
  content: { width: '100%', maxWidth: 820, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 12 },
  banner: { width: '100%', aspectRatio: 2.993, borderRadius: 22, overflow: 'hidden', justifyContent: 'center', backgroundColor: GREEN },
  bannerImg: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  bannerCopy: { width: '58%', paddingLeft: 16 },
  bannerEyebrow: { fontFamily: INTER.extrabold, fontSize: TextSize.micro, letterSpacing: 1.2, color: Colors.accent },
  bannerTitle: { fontFamily: INTER.bold, fontSize: 18, lineHeight: 22, color: Colors.white, marginTop: 4 },
  bannerSub: { fontFamily: INTER.regular, fontSize: 11, lineHeight: 15, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  loader: { marginTop: 48 },
  card: { marginTop: 14, padding: 16, borderRadius: 22, borderWidth: 1, borderColor: Colors.border, backgroundColor: '#FFFFFF' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tag: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, backgroundColor: Colors.successSoft },
  tagText: { fontFamily: INTER.semibold, fontSize: TextSize.caption, color: GREEN, textTransform: 'capitalize' },
  date: { fontFamily: INTER.regular, fontSize: TextSize.caption, color: Colors.textLight },
  country: { fontFamily: INTER.bold, fontSize: 16, color: GREEN, marginTop: 10 },
  visaType: { fontFamily: INTER.regular, fontSize: TextSize.body, color: Colors.textLight, marginTop: 2 },
  reference: { fontFamily: INTER.bold, fontSize: TextSize.body, color: '#1B6B4A', marginTop: 8 },
  button: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 14, paddingHorizontal: 15, borderRadius: 26, backgroundColor: GREEN },
  buttonText: { fontFamily: INTER.bold, fontSize: TextSize.body, color: Colors.white },
  detailButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, marginTop: 6 },
  detailText: { fontFamily: INTER.semibold, fontSize: TextSize.body, color: GREEN },
  documents: { gap: 8, marginTop: 4 },
  docRow: { flexDirection: 'row', marginTop: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: Colors.border },
  docItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 4 },
  docSep: { borderLeftWidth: 1, borderLeftColor: Colors.border, paddingLeft: 8 },
  docText: { flex: 1, fontFamily: INTER.regular, fontSize: 11, color: '#000000' },
  trackRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginTop: 6 },
  trackText: { fontFamily: INTER.bold, fontSize: TextSize.bodyLarge, color: '#000000' },
  art: { position: 'absolute', left: 0, right: 0, width: '100%', aspectRatio: 3.2 },
  artImg: { width: '100%', height: '100%' },
  document: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, borderRadius: 14, backgroundColor: Colors.surfaceMuted, borderWidth: 1, borderColor: Colors.border },
  docIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.successSoft },
  documentText: { flex: 1, fontFamily: INTER.regular, fontSize: TextSize.body, color: Colors.textDark },
  empty: { alignItems: 'center', marginTop: 24, padding: 24, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.border },
  emptyTitle: { fontFamily: INTER.bold, fontSize: TextSize.title, color: GREEN, marginTop: 10 },
  copy: { fontFamily: INTER.regular, fontSize: TextSize.body, lineHeight: 19, color: Colors.textLight, marginTop: 5, textAlign: 'center' },
});