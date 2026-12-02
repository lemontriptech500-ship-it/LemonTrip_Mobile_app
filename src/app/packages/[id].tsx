import { useAppLanguage } from '@/utils/intl';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { Alert } from '@/components/ui/Alert';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { PACKAGE_ROUTES, PackageProgress } from '@/components/packages/PackageUi';
import { EmptyState, FlowScreen, PrimaryButton, goBackOr, goTo, replaceTo } from '@/components/trains/TrainUi';
import { Colors } from '@/constants/colors';
import { Ui } from '@/constants/theme';
import { getPackageGallery } from '@/data/packageImages';
import type { TravelPackage } from '@/types/content';
import { useContentItems } from '@/utils/contentApi';
import { selectPackage } from '@/utils/packageBookingStore';
import { isInWishlist, toggleWishlist, useWishlist } from '@/utils/wishlistStore';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Image, ImageBackground, Linking, ScrollView, Share, StyleSheet, View, useWindowDimensions } from 'react-native';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const GREEN = '#103D30';
const TOP_EXPERIENCES = 4;
const HERO_HEIGHT = 180;

export default function PackageDetailScreen() {
  useAppLanguage();
  useWishlist();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items: travelPackages, loading } = useContentItems<TravelPackage>('package');
  const pkg = travelPackages.find((item) => item.id === id);
  const gallery = pkg ? getPackageGallery(pkg.id, pkg.title, pkg.destination, pkg.image, pkg.gallery) : [];
  const days = pkg?.itinerary ?? [];
  const journeyImages = days.length && gallery.length
    ? days.map((_, index) => gallery[index % gallery.length])
    : gallery;
  const heroGallery = [...new Set(journeyImages)];
  const { width } = useWindowDimensions();
  const heroWidth = Math.min(width, 760);
  const heroStep = heroWidth;
  const [activeHeroImage, setActiveHeroImage] = useState(0);
  const heroCarouselRef = useRef<ScrollView>(null);
  const activeHeroImageRef = useRef(0);
  const [showAllDays, setShowAllDays] = useState(false);
  const [showAllHighlights, setShowAllHighlights] = useState(false);
  const back = () => goBackOr(PACKAGE_ROUTES.list);

  useEffect(() => {
    if (heroGallery.length < 2) return;

    activeHeroImageRef.current = 0;
    setActiveHeroImage(0);
    heroCarouselRef.current?.scrollTo({ x: 0, animated: false });
    const timer = setInterval(() => {
      const next = (activeHeroImageRef.current + 1) % heroGallery.length;
      activeHeroImageRef.current = next;
      setActiveHeroImage(next);
      heroCarouselRef.current?.scrollTo({ x: next * heroStep, animated: next !== 0 });
    }, 4500);
    return () => clearInterval(timer);
  }, [heroGallery.length, heroStep, id]);

  const topBar = (
    <View style={s.topBar}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={back} style={s.backBtn}>
        <Ionicons name="arrow-back" size={22} color="#000000" />
      </TouchableOpacity>
      <Text accessibilityRole="header" style={s.topTitle}>Package Details</Text>
    </View>
  );

  const enquire = async () => {
    if (!pkg) return;
    const subject = encodeURIComponent(`Enquiry: ${pkg.title}`);
    const body = encodeURIComponent(`Hello LemonTrip, I would like to know more about ${pkg.title}.`);
    try { await Linking.openURL(`mailto:lemontripindia@gmail.com?subject=${subject}&body=${body}`); }
    catch { Alert.alert('Enquire about this journey', 'Contact lemontripindia@gmail.com to ask about this package.'); }
  };

  if (loading) return <LoadingScreen />;

  if (!pkg) {
    return (
      <FlowScreen headerTone="light">
        {topBar}
        <ScrollView>
          <EmptyState icon="umbrella-outline" title="Package not found" text="This journey is no longer available." action={<PrimaryButton variant="dark" label="Browse packages" onPress={() => replaceTo(PACKAGE_ROUTES.list)} />} />
        </ScrollView>
      </FlowScreen>
    );
  }

  const book = () => { selectPackage(pkg); goTo(PACKAGE_ROUTES.plan); };
  const share = () => { void Share.share({ message: `${pkg.title} · ${pkg.duration} · ${pkg.price} per person on LemonTrip` }).catch(() => undefined); };
  const saved = isInWishlist(pkg.id);
  const place = pkg.destination ?? pkg.location ?? 'Holiday package';
  const tripType = pkg.categories?.includes('International') ? 'International' : pkg.categories?.includes('Domestic') ? 'Domestic' : null;
  const highlights = pkg.highlights ?? [];
  const visibleHighlights = showAllHighlights ? highlights : highlights.slice(0, TOP_EXPERIENCES);
  const durationLines = pkg.duration.split(/,\s*/);

  const glance: { icon: IconName; lines: string[] }[] = [
    { icon: 'calendar-outline', lines: durationLines },
    ...(tripType ? [{ icon: 'airplane-outline' as IconName, lines: [tripType, 'Trip'] }] : []),
    { icon: 'people-outline', lines: ['Customisable', 'Package'] },
    ...(pkg.bestFor ? [{ icon: 'star-outline' as IconName, lines: [pkg.bestFor] }] : []),
  ];
  const stayGroups: { icon: IconName; title: string; values?: string[] }[] = [
    { icon: 'bed-outline', title: 'Stay', values: pkg.hotels },
    { icon: 'restaurant-outline', title: 'Meals', values: pkg.meals },
    { icon: 'car-outline', title: 'Transfers', values: pkg.transfers },
  ].filter((group) => group.values?.length);

  return (
    <FlowScreen headerTone="light" footer={
      <View style={s.footer}>
        <View style={s.footerPrice}>
          <Text style={s.footerCaption}>From · per person</Text>
          <Text style={s.footerAmount} numberOfLines={1}>{pkg.price} / person</Text>
        </View>
        <View style={s.footerAction}><PrimaryButton variant="dark" label="Select your trip" icon="arrow-forward" onPress={book} /></View>
      </View>
    }>
      {topBar}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.page}>
        <View style={s.content}>
          <View style={s.packageSummary}>
            <View style={s.summaryHeading}>
              <Text style={s.summaryTitle}>{pkg.title}</Text>
              <View style={s.summaryActions}>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={saved ? 'Remove package from wishlist' : 'Save package to wishlist'} onPress={() => toggleWishlist({ id: pkg.id, name: pkg.title, image: pkg.image, price: pkg.price, category: 'Packages', location: pkg.destination })} style={s.roundBtn}>
                  <Ionicons name={saved ? 'heart' : 'heart-outline'} size={18} color={saved ? '#D92D20' : GREEN} />
                </TouchableOpacity>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Share package" onPress={share} style={s.roundBtn}>
                  <Ionicons name="share-social-outline" size={18} color="#000000" />
                </TouchableOpacity>
              </View>
            </View>
            <Text style={s.summaryDescription}>{pkg.description}</Text>
          </View>

          <View style={s.heroFrame}>
            <ScrollView
              ref={heroCarouselRef}
              horizontal
              decelerationRate="fast"
              snapToInterval={heroStep}
              snapToAlignment="start"
              showsHorizontalScrollIndicator={false}
              style={s.heroGallery}
              contentContainerStyle={s.heroSliderContent}
              contentOffset={{ x: 0, y: 0 }}
              onMomentumScrollEnd={({ nativeEvent }) => {
                const pageIndex = Math.round(nativeEvent.contentOffset.x / heroStep);
                const index = Math.max(0, Math.min(heroGallery.length - 1, pageIndex));
                activeHeroImageRef.current = index;
                setActiveHeroImage(index);
              }}
            >
              {heroGallery.map((image, index) => (
                <ImageBackground
                  key={`${image}-${index}`}
                  accessibilityLabel={`${pkg.title} photo ${index + 1}`}
                  source={{ uri: image }}
                  imageStyle={s.heroSlideImage}
                  style={[s.heroSlide, { width: heroWidth }]}
                />
              ))}
            </ScrollView>
          </View>

          {heroGallery.length > 1 ? (
            <View style={s.heroDots}>
              {heroGallery.map((image, index) => <View key={`${image}-dot-${index}`} style={[s.heroDot, index === activeHeroImage && s.heroDotActive]} />)}
            </View>
          ) : null}

          <PackageProgress current={0} />

          {/* ---------- at a glance ---------- */}
          <View style={s.card}>
            <CardHead title="At a glance" subtitle="Key details for your trip" right={<View style={s.locPill}><Ionicons name="location" size={12} color="#000000" /><Text style={s.locPillText} numberOfLines={1}>{place}</Text></View>} />
            <View style={s.glanceGrid}>
              {glance.map((item) => (
                <View key={item.icon} style={s.glanceItem}>
                  <View style={s.glanceIcon}><Ionicons name={item.icon} size={17} color="#000000" /></View>
                  <View style={s.flex}>{item.lines.map((line) => <Text key={line} style={s.glanceText} numberOfLines={1}>{line}</Text>)}</View>
                </View>
              ))}
            </View>
          </View>

          {/* ---------- your journey ---------- */}
          {days.length ? (
            <View style={s.card}>
              <CardHead title="Your journey" subtitle="Day-by-day itinerary overview" right={<LinkButton label={showAllDays ? 'Hide details' : 'View full itinerary'} icon={showAllDays ? 'arrow-up' : 'arrow-forward'} onPress={() => setShowAllDays((v) => !v)} />} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tiles}>
                {days.map((day, i) => (
                  <View key={`${day.day}-${i}`} style={s.dayTile}>
                    <Image source={{ uri: gallery[i % gallery.length] }} style={s.dayImg} />
                    <Text style={s.tileTitle} numberOfLines={1}>{day.day}</Text>
                    <Text style={s.tileSub} numberOfLines={2}>{day.title}</Text>
                  </View>
                ))}
              </ScrollView>
              {showAllDays ? (
                <View style={s.timeline}>
                  {days.map((day, i) => (
                    <View key={`${day.day}-full-${i}`} style={s.stop}>
                      <View style={s.rail}>
                        <View style={s.node} />
                        {i < days.length - 1 ? <View style={s.link} /> : null}
                      </View>
                      <View style={s.stopCopy}>
                        <Text style={s.stopTitle}>{day.title}</Text>
                        <Text style={s.stopMeta}>{day.day}</Text>
                        {day.description ? <Text style={s.body}>{day.description}</Text> : null}
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          {/* ---------- top experiences ---------- */}
          {highlights.length ? (
            <View style={s.card}>
              <CardHead title="Top experiences" subtitle="Highlights included in this package" right={highlights.length > TOP_EXPERIENCES ? <LinkButton label={showAllHighlights ? 'Show less' : 'See all'} icon={showAllHighlights ? 'arrow-up' : 'arrow-forward'} onPress={() => setShowAllHighlights((v) => !v)} /> : undefined} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tiles}>
                {visibleHighlights.map((text, i) => (
                  <View key={`${text}-${i}`} style={s.expTile}>
                    <Image source={{ uri: gallery[(i + 1) % gallery.length] }} style={s.expImg} />
                    <Text style={s.tileSub} numberOfLines={3}>{text}</Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* ---------- stay, meals, transfers ---------- */}
          {stayGroups.length ? (
            <View style={s.card}>
              <CardHead title="Stay, meals & transfers" subtitle="How your trip is arranged" />
              {stayGroups.map((group) => (
                <View key={group.title} style={s.stayGroup}>
                  <View style={s.stayHead}><Ionicons name={group.icon} size={15} color="#000000" /><Text style={s.stayTitle}>{group.title}</Text></View>
                  {group.values!.map((value) => <Text key={value} style={s.stayText}>{value}</Text>)}
                </View>
              ))}
            </View>
          ) : null}

          {/* ---------- includes / excludes / terms ---------- */}
          <InfoCard title="Package includes" subtitle="What’s included in your trip" icon="checkmark">
            {pkg.inclusions?.map((value) => <Bullet key={value} icon="checkmark-circle" text={value} />)}
          </InfoCard>
          <InfoCard title="Package excludes" subtitle="What’s not included" icon="close">
            {pkg.exclusions?.map((value) => <Bullet key={value} icon="close-circle" text={value} />)}
          </InfoCard>
          <InfoCard title="Terms & cancellation" subtitle="Important information" icon="document-text">
            {pkg.terms ? <Text style={s.body}>{pkg.terms}</Text> : null}
            {pkg.cancellation ? <Text style={[s.body, pkg.terms ? s.bodyGap : null]}>{pkg.cancellation}</Text> : null}
          </InfoCard>

          <View style={s.notice}>
            <Ionicons name="information-circle-outline" size={20} color="#000000" />
            <Text style={s.noticeText}>Prices are per person on twin sharing. Choose your date, travellers and rooms next; availability is confirmed at booking.</Text>
          </View>
          <View style={s.enquireWrap}><PrimaryButton variant="soft" icon="mail-outline" label="Enquire about this package" onPress={() => void enquire()} /></View>
        </View>
      </ScrollView>
    </FlowScreen>
  );
}

/* ---------- small pieces ---------- */

function CardHead({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <View style={s.head}>
      <View style={s.headBar} />
      <View style={s.flex}>
        <Text style={s.cardTitle}>{title}</Text>
        {subtitle ? <Text style={s.cardSub}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

function LinkButton({ label, icon, onPress }: { label: string; icon: IconName; onPress: () => void }) {
  return (
    <TouchableOpacity accessibilityRole="button" onPress={onPress} hitSlop={8} style={s.link2}>
      <Text style={s.linkText}>{label}</Text>
      <Ionicons name={icon} size={14} color={GREEN} />
    </TouchableOpacity>
  );
}

function Bullet({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={s.bullet}>
      <Ionicons name={icon} size={15} color="#000000" />
      <Text style={s.bulletText}>{text}</Text>
    </View>
  );
}

/** Collapsible card with a large round icon, open by default. Hidden when it has nothing to show. */
function InfoCard({ title, subtitle, icon, children }: { title: string; subtitle: string; icon: IconName; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const items = Array.isArray(children) ? children.flat().filter(Boolean) : children;
  if (!items || (Array.isArray(items) && !items.length)) return null;
  return (
    <View style={s.card}>
      <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${open ? 'Collapse' : 'Expand'} ${title}`} onPress={() => setOpen((v) => !v)} style={s.infoHead}>
        <View style={s.infoIcon}><Ionicons name={icon} size={20} color="#000000" /></View>
        <View style={s.flex}>
          <Text style={s.cardTitle}>{title}</Text>
          <Text style={s.cardSub}>{subtitle}</Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={GREEN} />
      </TouchableOpacity>
      {open ? <View style={s.infoBody}>{children}</View> : null}
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  page: { paddingBottom: 20 },
  content: { width: '100%', maxWidth: 760, alignSelf: 'center' },

  topBar: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: Colors.surface },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20 },
  topTitle: { flex: 1, fontFamily: 'Lato-Bold', fontSize: 18, color: '#000000' },

  heroFrame: { alignSelf: 'stretch', width: '100%', height: HERO_HEIGHT, marginTop: 18, overflow: 'hidden', backgroundColor: '#FFFFFF' },
  heroGallery: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  heroSliderContent: { alignItems: 'stretch' },
  heroSlide: { height: HERO_HEIGHT, overflow: 'hidden', borderRadius: 14, backgroundColor: '#0E3B52' },
  heroSlideImage: { borderRadius: 14 },
  roundBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.white },
  heroDots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 10, marginBottom: 2 },
  heroDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#C6D0CC' },
  heroDotActive: { width: 18, backgroundColor: GREEN },
  packageSummary: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 2 },
  summaryHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  summaryTitle: { flex: 1, fontFamily: 'Lato-Black', fontSize: 20, lineHeight: 25, color: Colors.textDark },
  summaryActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  summaryDescription: { fontFamily: 'Lato-Regular', fontSize: 13, lineHeight: 18, color: Colors.textLight, marginTop: 4 },

  card: { ...Ui.card, marginHorizontal: 10, marginBottom: 12, padding: 14, borderRadius: 22 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headBar: { width: 3, alignSelf: 'stretch', minHeight: 32, borderRadius: 2, backgroundColor: GREEN },
  cardTitle: { fontFamily: 'Lato-Black', fontSize: 17, color: Colors.textDark },
  cardSub: { fontFamily: 'Lato-Regular', fontSize: 12, color: Colors.textLight, marginTop: 1 },
  locPill: { maxWidth: 130, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: Colors.white },
  locPillText: { fontFamily: 'Lato-Bold', fontSize: 11, color: Colors.textDark, flexShrink: 1 },
  link2: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  linkText: { fontFamily: 'Lato-Bold', fontSize: 12, color: GREEN },

  glanceGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12, marginTop: 14 },
  glanceItem: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: 8 },
  glanceIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: Colors.white },
  glanceText: { fontFamily: 'Lato-Regular', fontSize: 12, lineHeight: 16, color: Colors.textDark },

  tiles: { gap: 10, paddingTop: 12 },
  dayTile: { width: 116 },
  dayImg: { width: 116, height: 72, borderRadius: 12, backgroundColor: Colors.surfaceMuted },
  expTile: { width: 128 },
  expImg: { width: 128, height: 76, borderRadius: 12, backgroundColor: Colors.surfaceMuted },
  tileTitle: { fontFamily: 'Lato-Black', fontSize: 12, color: Colors.textDark, marginTop: 6 },
  tileSub: { fontFamily: 'Lato-Regular', fontSize: 11, lineHeight: 15, color: Colors.textLight, marginTop: 3 },

  timeline: { marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: Colors.border },
  stop: { flexDirection: 'row', gap: 12 },
  rail: { alignItems: 'center', width: 16 },
  node: { width: 14, height: 14, borderRadius: 7, backgroundColor: Colors.white, borderWidth: 3, borderColor: GREEN, marginTop: 2 },
  link: { flex: 1, width: 2, backgroundColor: '#C8DCD3', marginTop: 2 },
  stopCopy: { flex: 1, minWidth: 0, paddingBottom: 16 },
  stopTitle: { fontFamily: 'Lato-Black', fontSize: 13, color: Colors.textDark },
  stopMeta: { fontFamily: 'Lato-Bold', fontSize: 11, color: Colors.secondary, marginTop: 2, marginBottom: 4 },
  body: { fontFamily: 'Lato-Regular', fontSize: 12, lineHeight: 18, color: Colors.textDark },
  bodyGap: { marginTop: 10 },

  stayGroup: { marginTop: 12 },
  stayHead: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 4 },
  stayTitle: { fontFamily: 'Lato-Black', fontSize: 13, color: Colors.textDark },
  stayText: { fontFamily: 'Lato-Regular', fontSize: 12, lineHeight: 18, color: Colors.textDark, paddingLeft: 22 },

  infoHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  infoIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: Colors.white },
  infoBody: { marginTop: 10, paddingLeft: 52 },
  bullet: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 3 },
  bulletText: { flex: 1, fontFamily: 'Lato-Regular', fontSize: 12, lineHeight: 17, color: Colors.textDark },

  notice: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 10, marginBottom: 12, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: Colors.white },
  noticeText: { flex: 1, fontFamily: 'Lato-Regular', fontSize: 11, lineHeight: 16, color: Colors.textDark },
  enquireWrap: { marginHorizontal: 10 },

  footer: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, width: '100%', maxWidth: 760, alignSelf: 'center' },
  footerPrice: { flexShrink: 1, minWidth: 110, paddingRight: 14, borderRightWidth: 1, borderRightColor: Colors.border },
  footerCaption: { fontFamily: 'Lato-Regular', fontSize: 10, color: Colors.textLight },
  footerAmount: { fontFamily: 'Lato-Black', fontSize: 16, color: Colors.textDark, marginTop: 2 },
  footerAction: { flex: 1 },
});