import { useAppLanguage } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { Text, TextInput } from '@/components/ui/Text';
import { Ui } from '@/constants/theme';
import { Colors } from '@/constants/colors';
import type { PackageCategory, TravelPackage } from '@/types/content';
import { useContentItems } from '@/utils/contentApi';
import { isInWishlist, toggleWishlist, useWishlist } from '@/utils/wishlistStore';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ImageBackground, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { getPackageGallery } from '@/data/packageImages';

const GREEN = '#103D30';
const FEELINGS: PackageCategory[] = ['International', 'Domestic'];
const FALLBACK_SLIDES = [
  { id: 'travel-escape', title: 'Find your next escape', image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=85' },
  { id: 'coastal-getaway', title: 'Make time for the coast', image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=85' },
  { id: 'mountain-retreat', title: 'Take the scenic route', image: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=85' },
];

function shuffleBySeed<T>(items: readonly T[], seed: number) {
  const shuffled = [...items];
  let state = Math.floor(seed * 2_147_483_646) + 1;
  const random = () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

export default function PackagesListScreen() {
  useAppLanguage();
  useWishlist();
  const { width } = useWindowDimensions();
  const [shuffleSeed, setShuffleSeed] = useState(() => Math.random());
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<PackageCategory | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const carouselRef = useRef<ScrollView>(null);
  const activeSlideRef = useRef(0);
  const { items, loading, error } = useContentItems<TravelPackage>('package');
  const shuffledItems = useMemo(() => shuffleBySeed(items, shuffleSeed), [items, shuffleSeed]);
  const slideWidth = Math.max(240, Math.min(width, 760) - 40);
  const slides = useMemo(() => {
    const packageSlides = items.map((item) => ({
      id: item.id,
      image: getPackageGallery(item.id, item.title, item.destination, item.image, item.gallery)[0],
      title: item.destination ?? item.title,
    }));
    return [...packageSlides, ...FALLBACK_SLIDES].slice(0, 3);
  }, [items]);
  const results = useMemo(() => shuffledItems.filter((item) => {
    const search = query.trim().toLowerCase();
    const okQuery = !search || `${item.title} ${item.destination ?? ''} ${item.description}`.toLowerCase().includes(search);
    return okQuery && (!category || item.categories?.includes(category));
  }), [category, query, shuffledItems]);
  const curatedPackages = useMemo(() => {
    const slidePackageIds = new Set(slides.map((slide) => slide.id));
    return [
      ...results.filter((item) => !slidePackageIds.has(item.id)),
      ...results.filter((item) => slidePackageIds.has(item.id)),
    ];
  }, [results, slides]);

  useFocusEffect(useCallback(() => {
    setShuffleSeed(Math.random());
  }, []));

  useEffect(() => {
    const timer = setInterval(() => {
      const next = (activeSlideRef.current + 1) % slides.length;
      activeSlideRef.current = next;
      setActiveSlide(next);
      carouselRef.current?.scrollTo({ x: next * (slideWidth + 10), animated: true });
    }, 4500);
    return () => clearInterval(timer);
  }, [slideWidth, slides.length]);

  return (
    <View style={s.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
        <View style={s.content}>
          <View style={s.searchCard}>
            <View style={s.searchPill}>
              <Ionicons name="search-outline" size={20} color={Colors.textLight} />
              <TextInput value={query} onChangeText={setQuery} placeholder="Where do you want to go?" placeholderTextColor={Colors.textLight} style={s.searchInput} returnKeyType="search" accessibilityLabel="Search packages" />
              {query ? (
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Clear package search" onPress={() => setQuery('')} style={s.clearSearch}>
                  <Ionicons name="close-circle" size={20} color={Colors.textLight} />
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Filter packages"
                accessibilityState={{ expanded: showFilters, selected: category !== null }}
                onPress={() => setShowFilters((visible) => !visible)}
                style={[s.filterBtn, showFilters && s.filterBtnActive]}
              >
                <Ionicons name={showFilters ? 'options' : 'options-outline'} size={20} color={Colors.white} />
              </TouchableOpacity>
            </View>
            {showFilters ? (
              <View style={s.categoryTabs}>
                {[null, ...FEELINGS].map((c) => (
                  <TouchableOpacity key={c ?? 'all'} accessibilityRole="button" accessibilityState={{ selected: category === c }} onPress={() => setCategory(c)} style={[s.categoryTab, category === c && s.categoryTabOn]}>
                    <Text style={[s.categoryTabText, category === c && s.categoryTabTextOn]}>{c ?? 'All'}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}
          </View>
          <View style={s.carouselWrap}>
            <ScrollView
              ref={carouselRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.carouselRow}
              snapToInterval={slideWidth + 10}
              snapToAlignment="start"
              decelerationRate="fast"
              onMomentumScrollEnd={({ nativeEvent }) => {
                const index = Math.max(0, Math.min(slides.length - 1, Math.round(nativeEvent.contentOffset.x / (slideWidth + 10))));
                activeSlideRef.current = index;
                setActiveSlide(index);
              }}
            >
              {slides.map((slide) => (
                <ImageBackground key={slide.id} accessibilityLabel={`${slide.title} travel inspiration`} source={{ uri: slide.image }} style={[s.heroSlide, { width: slideWidth }]} imageStyle={s.heroImage}>
                  <View pointerEvents="none" style={s.heroShade} />
                  <Text style={s.heroTitle} numberOfLines={2}>{slide.title}</Text>
                </ImageBackground>
              ))}
            </ScrollView>
            <View style={s.heroDots}>
              {slides.map((slide, index) => <View key={slide.id} style={[s.heroDot, index === activeSlide && s.heroDotActive]} />)}
            </View>
          </View>
          <View style={[s.pad, s.headRow]}>
            <Text style={s.title}>{category ?? 'Curated packages'}</Text>
            <Text style={s.count}>{curatedPackages.length} packages</Text>
          </View>
          {loading ? <View style={s.empty}><Text style={s.emptyTitle}>Loading journeys...</Text></View> : error ? <View style={s.empty}><Text style={s.emptyTitle}>{error}</Text></View> : curatedPackages.length ? (
            <View style={s.grid}>{curatedPackages.map((item) => <PackageCard key={item.id} item={item} />)}</View>
          ) : (
            <View style={s.empty}>
              <Text style={s.emptyTitle}>No journeys in this collection yet</Text>
              <TouchableOpacity accessibilityRole="button" onPress={() => { setCategory(null); setQuery(''); }} style={s.clear}><Text style={s.clearText}>See all journeys</Text></TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const tagIcon = (text: string): React.ComponentProps<typeof Ionicons>['name'] => {
  const t = text.toLowerCase();
  if (/beach|water|island|lake|cruise|sea/.test(t)) return 'water-outline';
  if (/city|dubai|explore|burj|tower|mall|skyline/.test(t)) return 'business-outline';
  if (/mountain|snow|trek|hill|gulmarg|valley/.test(t)) return 'triangle-outline';
  return 'leaf-outline';
};

function PackageCard({ item }: { item: TravelPackage }) {
  const cover = getPackageGallery(item.id, item.title, item.destination, item.image, item.gallery)[0];
  const saved = isInWishlist(item.id);
  const place = item.destination ?? 'Holiday package';
  const open = () => router.push(`/packages/${item.id}`);
  const extra = item.highlights.length - 2;
  const amount = item.price.replace(/\s*\/\s*person/i, '');
  return (
    <View style={s.card}>
      <TouchableOpacity accessibilityRole="button" activeOpacity={0.92} onPress={open}>
        <ImageBackground source={{ uri: cover }} style={s.photo}>
          <View style={s.photoTop}>
            <View style={s.pill}><Ionicons name="location" size={15} color="#000000" /><Text style={s.pillText} numberOfLines={1}>{item.title}</Text></View>
            <View style={s.heartSpace} />
          </View>
        </ImageBackground>
        <View style={s.body}>
          <View style={s.bodyLeft}>
            <Text style={s.cardTitle} numberOfLines={1}>{item.title}</Text>
            <View style={s.metaRow}><Ionicons name="time-outline" size={15} color={Colors.textLight} /><Text style={s.meta}>{item.duration}</Text></View>
            <View style={s.tags}>
              {item.highlights.slice(0, 2).map((h) => <View key={h} style={s.tag}><Ionicons name={tagIcon(h)} size={14} color="#000000" /><Text style={s.tagText} numberOfLines={1}>{h}</Text></View>)}
              {extra > 0 ? <View style={s.tag}><Text style={s.tagText}>{`+${extra}`}</Text></View> : null}
            </View>
          </View>
          <View style={s.priceBox}>
            <View>
              <Text style={s.priceLabel}>{'FROM \u00B7 PER PERSON'}</Text>
              <Text style={s.price}>{amount}</Text>
              <Text style={s.perPerson}>per person</Text>
            </View>
            <View style={s.arrow}><Ionicons name="arrow-forward" size={18} color={Colors.white} /></View>
          </View>
        </View>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={saved ? 'Remove from wishlist' : 'Add to wishlist'} onPress={() => toggleWishlist({ id: item.id, name: item.title, image: cover, price: item.price, category: 'Packages', location: place })} style={[s.heart, s.heartPos]}>
        <Ionicons name={saved ? 'heart' : 'heart-outline'} size={20} color={saved ? Colors.error : GREEN} />
      </TouchableOpacity>
    </View>
  );
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  page: { paddingBottom: 34 },
  content: { width: '100%', maxWidth: 760, alignSelf: 'center' },
  pad: { paddingHorizontal: 10, marginTop: 18 },
  searchCard: { ...Ui.card, marginHorizontal: 10, marginTop: 10, padding: 10, borderRadius: 18, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.borderStrong },
  searchPill: { minHeight: 46, paddingLeft: 14, paddingRight: 5, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 23, backgroundColor: '#F7F9F7', borderWidth: 1, borderColor: Colors.border },
  searchInput: { flex: 1, minWidth: 0, color: Colors.textDark, fontFamily: 'Lato-Regular', fontSize: 14, paddingVertical: 10 },
  filterBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: GREEN },
  filterBtnActive: { backgroundColor: Colors.primaryDark },
  clearSearch: { padding: 4 },
  categoryTabs: { flexDirection: 'row', gap: 8, marginTop: 10 },
  categoryTab: { flex: 1, minHeight: 34, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, borderRadius: 18, backgroundColor: Colors.background },
  categoryTabOn: { backgroundColor: GREEN },
  categoryTabText: { fontFamily: 'Lato-Regular', fontSize: 12, color: Colors.textDark },
  categoryTabTextOn: { fontFamily: 'Lato-Bold', color: Colors.white },
  carouselWrap: { marginTop: 14 },
  carouselRow: { gap: 10, paddingHorizontal: 10 },
  heroSlide: { height: 170, justifyContent: 'flex-end', overflow: 'hidden', borderRadius: 22, backgroundColor: Colors.surfaceMuted, padding: 16 },
  heroImage: { borderRadius: 22 },
  heroShade: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(12,48,38,0.32)' },
  heroTitle: { maxWidth: '80%', color: Colors.white, fontFamily: 'Lato-Black', fontSize: 20, lineHeight: 25, textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
  heroDots: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingTop: 8 },
  heroDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.borderStrong },
  heroDotActive: { width: 18, backgroundColor: GREEN },
  title: { fontFamily: 'Lato-Black', fontSize: 18, color: Colors.primaryDark, marginTop: 3 },
  headRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  count: { fontFamily: 'Lato-Regular', fontSize: 13, color: Colors.textLight },
  grid: { gap: 14, paddingHorizontal: 10, marginTop: 12 },
  card: { ...Ui.card, overflow: 'hidden', borderRadius: 26, backgroundColor: '#FFFFFF', borderColor: Colors.borderStrong, shadowOpacity: 0.035, shadowRadius: 12, elevation: 1 },
  photo: { height: 140, padding: 12 },
  photoTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  pill: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.95)' },
  pillText: { fontFamily: 'Lato-Bold', fontSize: 12, color: Colors.textDark, flexShrink: 1 },
  heart: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.white },
  heartPos: { position: 'absolute', top: 12, right: 12 },
  heartSpace: { width: 34, height: 34 },
  arrow: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: GREEN },
  body: { flexDirection: 'row', alignItems: 'stretch', gap: 10, padding: 14 },
  cardTitle: { fontFamily: 'Lato-Black', fontSize: 17, color: Colors.textDark },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  meta: { fontFamily: 'Lato-Regular', fontSize: 13, color: Colors.textLight },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  tag: { maxWidth: 120, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.border },
  tagText: { fontFamily: 'Lato-Regular', fontSize: 11, color: Colors.textDark, flexShrink: 1 },
  bodyLeft: { flex: 1, minWidth: 0 },
  priceBox: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 10, borderLeftWidth: 1, borderLeftColor: Colors.border },
  priceLabel: { fontFamily: 'Lato-Bold', fontSize: 8, letterSpacing: 0.4, color: Colors.textLight },
  price: { fontFamily: 'Lato-Black', fontSize: 15, color: Colors.textDark, marginTop: 3 },
  perPerson: { fontFamily: 'Lato-Regular', fontSize: 11, color: Colors.textLight, marginTop: 1 },
  empty: { minHeight: 140, alignItems: 'center', justifyContent: 'center', marginHorizontal: 10, marginTop: 12, padding: 20, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  emptyTitle: { fontFamily: 'Lato-Bold', fontSize: 14, color: Colors.textDark, textAlign: 'center' },
  clear: { minHeight: 40, marginTop: 10, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 20, backgroundColor: GREEN },
  clearText: { fontFamily: 'Lato-Bold', fontSize: 13, color: Colors.white },
});