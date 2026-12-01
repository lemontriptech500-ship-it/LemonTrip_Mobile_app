import { useAppLanguage } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { Text, TextInput } from '@/components/ui/Text';
import { Colors } from '@/constants/colors';
import { Ui } from '@/constants/theme';
import type { Destination, TravelPackage } from '@/types/content';
import { useAuth } from '@/utils/authStore';
import { useContentItems } from '@/utils/contentApi';
import { isInWishlist, toggleWishlist, useWishlist } from '@/utils/wishlistStore';
import { getPackageGallery } from '@/data/packageImages';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, ImageBackground, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

// Explore uses a slightly smaller type scale than the shared TextSize.
const TextSize = { micro: 10, caption: 11, body: 13, bodyLarge: 14, title: 16, heading: 18, displaySmall: 20 } as const;
const LATO = { regular: 'Lato-Regular', bold: 'Lato-Bold', black: 'Lato-Black' } as const;

const destinationCountries: Record<string, string> = {
  dubai: 'UAE',
  maldives: 'Maldives',
  thailand: 'Thailand',
  singapore: 'Singapore',
  europe: 'France & Europe',
  kashmir: 'India',
  kerala: 'India',
  jaipur: 'India',
};

const featuredDestinations: Destination[] = [
  { id: 'kashmir', name: 'Kashmir', image: 'https://images.unsplash.com/photo-1595815771614-ade9d652a65d?w=900&q=88', priceFrom: 'Snowy mountains & serene lakes' },
  { id: 'kerala', name: 'Kerala', image: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=900&q=88', priceFrom: 'God’s own country' },
  { id: 'dubai', name: 'Dubai', image: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=900&q=88', priceFrom: 'Modern city, endless experiences' },
  { id: 'jaipur', name: 'Jaipur', image: 'https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?w=900&q=88', priceFrom: 'Royal heritage & culture' },
  { id: 'singapore', name: 'Singapore', image: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=900&q=88', priceFrom: 'Modern & vibrant' },
];

// Travel styles are shown as icon tiles (same pattern as the Home service grid).
const experienceTypes: { name: string; filter: string; icon: IconName }[] = [
  { name: 'Adventure', filter: 'Adventure', icon: 'airplane-outline' },
  { name: 'Beach', filter: 'Beach', icon: 'sunny-outline' },
  { name: 'Mountains', filter: 'Mountains', icon: 'trail-sign-outline' },
  { name: 'Family', filter: 'Family', icon: 'people-outline' },
  { name: 'Honeymoon', filter: 'Honeymoon', icon: 'heart-outline' },
  { name: 'Weekend', filter: 'Weekend', icon: 'calendar-outline' },
  { name: 'Luxury', filter: 'Luxury', icon: 'diamond-outline' },
];

const TOP_EXPERIENCES = [
  { name: 'Beaches', filter: 'Beach', image: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=900&q=88' },
  { name: 'Adventure', filter: 'Adventure', image: 'https://images.unsplash.com/photo-1595815771614-ade9d652a65d?w=900&q=88' },
  { name: 'Luxury', filter: 'Luxury', image: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=900&q=88' },
];
const popularSearches = ['Dubai', 'Maldives', 'Bali', 'Kashmir', 'Weekend getaways'];
const POPULAR_CHIPS = ['Dubai', 'Maldives', 'Bali', 'Singapore', 'Thailand'];
const filterOptions = {
  duration: ['Any', '1-5 nights', '6+ nights'],
  budget: ['Any', 'Under ₹30k', '₹30k+'],
  destination: ['Any', 'Dubai', 'Bali', 'Kashmir'],
  category: ['Any', 'Luxury', 'Popular', 'Best seller'],
};
type FilterKey = keyof typeof filterOptions;
const defaultFilters: Record<FilterKey, string> = { duration: 'Any', budget: 'Any', destination: 'Any', category: 'Any' };

export default function ExploreScreen() {
  useAppLanguage();
  useWishlist();
  const user = useAuth();
  const { width } = useWindowDimensions();
  const isWide = width >= 900;
  const [query, setQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Record<FilterKey, string>>(defaultFilters);
  const [selectedExperience, setSelectedExperience] = useState<string | null>(null);
  const [tripPreference, setTripPreference] = useState<string | null>(null);
  const { items: travelPackages } = useContentItems<TravelPackage>('package');
  const { items: destinations } = useContentItems<Destination>('destination');

  const destinationList = destinations.length ? destinations : featuredDestinations;

  const selectSearch = (value: string) => {
    setQuery(value);
    setRecentSearches((current) => [value, ...current.filter((item) => item.toLowerCase() !== value.toLowerCase())].slice(0, 4));
    setShowSuggestions(false);
  };

  const filteredDestinations = useMemo(() => {
    const search = query.trim().toLowerCase();
    return destinationList.filter((destination) => {
      const country = destinationCountries[destination.id] ?? '';
      return !search || `${destination.name} ${country}`.toLowerCase().includes(search);
    });
  }, [destinationList, query]);

  const filteredPackages = useMemo(() => {
    return travelPackages.filter((item) => {
      const nights = Number(item.duration.match(/\d+/)?.[0] ?? 0);
      const price = Number(item.price.replace(/[^\d]/g, ''));
      const destinationFilter = filters.destination.toLowerCase();
      const matchesDestination = filters.destination === 'Any' || item.title.toLowerCase().includes(destinationFilter);
      const text = `${item.title} ${item.badge ?? ''} ${item.highlights.join(' ')}`.toLowerCase();
      const matchesCategory = filters.category === 'Any' || text.includes(filters.category.toLowerCase());
      const matchesDuration = filters.duration === 'Any'
        || (filters.duration === '1-5 nights' && nights <= 5)
        || (filters.duration === '6+ nights' && nights >= 6);
      const matchesBudget = filters.budget === 'Any'
        || (filters.budget === 'Under ₹30k' && price < 30000)
        || (filters.budget === '₹30k+' && price >= 30000);
      const experienceText = selectedExperience?.toLowerCase();
      const matchesExperience = !experienceText || text.includes(experienceText)
        || (experienceText === 'beach' && /bali|maldives|dubai/i.test(item.title))
        || (experienceText === 'mountains' && /kashmir/i.test(item.title))
        || (experienceText === 'honeymoon' && /bali|maldives/i.test(item.title))
        || (experienceText === 'adventure' && /safari|explorer|scenic/i.test(`${item.title} ${item.highlights.join(' ')}`))
        || (experienceText === 'weekend' && nights <= 5)
        || (experienceText === 'family' && /popular|best seller/i.test(item.badge ?? ''))
        || (experienceText === 'luxury' && /luxury/i.test(`${item.title} ${item.badge ?? ''}`));

      return matchesDestination && matchesCategory && matchesDuration && matchesBudget && matchesExperience;
    });
  }, [filters, selectedExperience, travelPackages]);

  const suggestions = query.trim()
    ? destinationList
      .filter((destination) => `${destination.name} ${destinationCountries[destination.id] ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()))
      .map((destination) => destination.name)
      .slice(0, 5)
    : [];

  const suggestionItems = query.trim() ? suggestions : recentSearches.length ? recentSearches : popularSearches;
  const activeFilterEntries = (Object.keys(filters) as FilterKey[]).filter((key) => filters[key] !== 'Any');
  const activeFilterCount = activeFilterEntries.length + (selectedExperience ? 1 : 0);
  const clearAll = () => { setFilters(defaultFilters); setSelectedExperience(null); setQuery(''); };

  return (
    <View style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.pageWidth}>

          <View style={styles.heroWrap}>
          <View style={styles.hero}>
            <Image source={require('../../../../assets/images/explore-hero.webp')} resizeMode="cover" style={styles.heroImg} />
          </View>
          </View>

          {/* Destination discovery search and filters */}
          <View style={styles.searchStrip}>
            <View style={styles.searchPill}>
              <Ionicons name="search-outline" size={22} color={Colors.textLight} />
              <TextInput
                value={query}
                onChangeText={(value) => { setQuery(value); setShowSuggestions(true); }}
                onFocus={() => { setShowSuggestions(true); setShowFilters(false); }}
                onSubmitEditing={() => query.trim() && selectSearch(query.trim())}
                placeholder="Search 'Dubai' or 'Kashmir'"
                placeholderTextColor={Colors.textLight}
                style={styles.searchText}
                returnKeyType="search"
                accessibilityLabel="Search destinations"
              />
              {query ? (
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQuery('')} style={styles.clearSearch}>
                  <Ionicons name="close-circle" size={20} color={Colors.textLight} />
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Toggle filters"
                onPress={() => { setShowFilters((visible) => !visible); setShowSuggestions(false); }}
                style={[styles.filterCircle, showFilters && styles.filterCircleActive]}>
                <Ionicons name="options-outline" size={22} color={Colors.white} />
                {activeFilterCount > 0 ? <View style={styles.filterBadge}><Text style={styles.filterBadgeText}>{activeFilterCount}</Text></View> : null}
              </TouchableOpacity>
            </View>

            <ScrollView horizontal style={styles.travelStyleScroller} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.travelStyleScroll}>
              {experienceTypes.map((experience) => {
                const selected = selectedExperience === experience.filter;
                return (
                  <TouchableOpacity key={experience.name} accessibilityRole="button" accessibilityState={{ selected }} style={styles.travelStyleItem} activeOpacity={0.85} onPress={() => setSelectedExperience((current) => current === experience.filter ? null : experience.filter)}>
                    <View style={[styles.travelStyleIcon, selected && styles.travelStyleIconSelected]}>
                      <Ionicons name={experience.icon} size={19} color="#000000" />
                    </View>
                    <Text style={[styles.travelStyleText, selected && styles.travelStyleTextSelected]} numberOfLines={1}>{experience.name}</Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity accessibilityRole="button" style={styles.travelStyleItem} activeOpacity={0.85} onPress={() => router.navigate('/(tabs)/explore/packages')}>
                <View style={styles.travelStyleIcon}>
                  <Ionicons name="grid-outline" size={19} color="#000000" />
                </View>
                <Text style={styles.travelStyleText} numberOfLines={1}>All journeys</Text>
              </TouchableOpacity>
            </ScrollView>

            <View style={styles.popInCard}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.popRow}>
                {POPULAR_CHIPS.map((place) => {
                  const on = query.trim() ? query.trim().toLowerCase() === place.toLowerCase() : place === 'Dubai';
                  return (
                    <TouchableOpacity key={place} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => selectSearch(place)} style={[styles.popChip, on && styles.popChipOn]}>
                      <Text style={[styles.popChipText, on && styles.popChipTextOn]}>{place}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {showSuggestions ? (
              <View style={styles.dropPanel}>
                <Text style={styles.dropHeading}>{query.trim() ? 'Destinations' : recentSearches.length ? 'Recent searches' : 'Popular searches'}</Text>
                {suggestionItems.length ? suggestionItems.map((item, index) => (
                  <TouchableOpacity key={`${item}-${index}`} style={[styles.suggestionRow, index === suggestionItems.length - 1 && styles.suggestionRowLast]} onPress={() => selectSearch(item)}>
                    <Ionicons name={query.trim() ? 'location-outline' : recentSearches.length ? 'time-outline' : 'trending-up-outline'} size={19} color={Colors.primary} />
                    <Text style={styles.suggestionText}>{item}</Text>
                    <Ionicons name="arrow-forward" size={16} color={Colors.textLight} />
                  </TouchableOpacity>
                )) : <Text style={styles.noSuggestions}>No matching destinations yet.</Text>}
              </View>
            ) : null}

            {showFilters ? (
              <View style={styles.dropPanel}>
                {(Object.keys(filterOptions) as FilterKey[]).map((filterName) => (
                  <View key={filterName} style={styles.filterGroup}>
                    <Text style={styles.filterLabel}>{filterName}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterOptions}>
                      {filterOptions[filterName].map((option) => {
                        const selected = filters[filterName] === option;
                        return (
                          <TouchableOpacity key={option} onPress={() => setFilters((current) => ({ ...current, [filterName]: option }))} style={[styles.filterChip, selected && styles.filterChipSelected]}>
                            <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>{option}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                ))}
                <View style={styles.filterActions}>
                  <TouchableOpacity onPress={() => setFilters(defaultFilters)}><Text style={styles.resetText}>Reset</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => setShowFilters(false)} style={styles.applyButton}><Text style={styles.applyText}>Show journeys</Text></TouchableOpacity>
                </View>
              </View>
            ) : null}
          </View>

          {/* Handpicked journeys */}
          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Handpicked journeys</Text>
              <TouchableOpacity onPress={() => router.navigate('/(tabs)/explore/packages')}><Text style={styles.linkText}>All journeys</Text></TouchableOpacity>
            </View>

            {activeFilterCount > 0 ? (
              <View style={styles.activeFilters}>
                {selectedExperience ? (
                  <TouchableOpacity style={styles.activeFilter} onPress={() => setSelectedExperience(null)}>
                    <Text style={styles.activeFilterText}>{selectedExperience}</Text>
                    <Ionicons name="close" size={14} color={Colors.primary} />
                  </TouchableOpacity>
                ) : null}
                {activeFilterEntries.map((name) => (
                  <TouchableOpacity key={name} style={styles.activeFilter} onPress={() => setFilters((current) => ({ ...current, [name]: 'Any' }))}>
                    <Text style={styles.activeFilterText}>{filters[name]}</Text>
                    <Ionicons name="close" size={14} color={Colors.primary} />
                  </TouchableOpacity>
                ))}
                <TouchableOpacity onPress={clearAll} style={styles.clearAll}><Text style={styles.linkText}>Clear all</Text></TouchableOpacity>
              </View>
            ) : null}

            {filteredPackages.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.packageRow}>
                {filteredPackages.map((item) => (
                  <TouchableOpacity key={item.id} style={styles.packageCard} activeOpacity={0.9} onPress={() => router.push(`/packages/${item.id}`)}>
                    <ImageBackground source={{ uri: getPackageGallery(item.id, item.title, item.destination, item.image, item.gallery)[0] }} style={styles.packageImage} imageStyle={styles.packageImageStyle}>
                      {item.badge ? <Text style={styles.packageBadge}>{item.badge}</Text> : <View />}
                      {item.rating ? <View style={styles.packageRating}><Ionicons name="star" size={13} color={Colors.accent} /><Text style={styles.packageRatingText}>{item.rating.replace(/[^0-9.]/g, '')}</Text></View> : null}
                    </ImageBackground>
                    <View style={styles.packageBody}>
                      <Text style={styles.packageTitle} numberOfLines={2}>{item.title}</Text>
                      <View style={styles.packageMeta}><Ionicons name="time-outline" size={15} color={Colors.textLight} /><Text style={styles.packageDuration}>{item.duration}</Text></View>
                      <View style={styles.packageBottom}>
                        <View><Text style={styles.priceLabel}>Starting from</Text><Text style={styles.packagePrice}>{item.price}</Text></View>
                        <View style={styles.packageArrow}><Ionicons name="arrow-forward" size={16} color={Colors.white} /></View>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>No journeys match those filters. Try a broader search.</Text>
                <TouchableOpacity onPress={clearAll} style={styles.emptyButton}><Text style={styles.applyText}>Clear filters</Text></TouchableOpacity>
              </View>
            )}
          </View>

          {/* Trending destinations */}
          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Trending destinations</Text>
              <TouchableOpacity onPress={() => router.push('/destinations')}><View style={styles.popularViewAll}><Text style={styles.linkText}>See all</Text><Ionicons name="chevron-forward" size={16} color="#103D30" /></View></TouchableOpacity>
            </View>
            {filteredDestinations.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.destinationRow}>
                {filteredDestinations.map((item) => {
                  const saved = isInWishlist(item.id);
                  return (
                    <TouchableOpacity key={item.id} style={styles.destinationCard} activeOpacity={0.9} onPress={() => router.push({ pathname: "/destinations/[id]", params: { id: item.id } })}>
                      <ImageBackground source={{ uri: item.image }} style={styles.destinationImage} imageStyle={styles.destinationImageStyle}>
                        <View style={styles.destinationShade} />
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={saved ? `Remove ${item.name} from wishlist` : `Add ${item.name} to wishlist`}
                          style={styles.saveButton}
                          onPress={() => toggleWishlist({ id: item.id, name: item.name, image: item.image, price: item.priceFrom, category: 'Destinations', location: item.name })}>
                          <Ionicons name={saved ? 'heart' : 'heart-outline'} size={20} color={saved ? Colors.error : Colors.primaryDark} />
                        </TouchableOpacity>
                        <View>
                          <Text style={styles.destinationCountry}>{destinationCountries[item.id] ?? 'Explore'}</Text>
                          <Text style={styles.destinationName}>{item.name}</Text>
                          <Text style={styles.destinationPrice} numberOfLines={2}>{item.priceFrom}</Text>
                        </View>
                      </ImageBackground>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            ) : (
              <View style={styles.emptyState}><Text style={styles.emptyStateText}>No places match “{query}”. Try another destination.</Text></View>
            )}
          </View>

          {/* Top experiences */}
          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Top experiences</Text>
              <TouchableOpacity accessibilityRole="button" onPress={() => router.navigate('/(tabs)/explore/packages')} style={styles.popularViewAll}>
                <Text style={styles.linkText}>See all</Text>
                <Ionicons name="chevron-forward" size={16} color="#103D30" />
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.expRow}>
              {TOP_EXPERIENCES.map((e) => (
                <TouchableOpacity key={e.name} accessibilityRole="button" activeOpacity={0.9} onPress={() => setSelectedExperience(e.filter)} style={styles.expCard}>
                  <ImageBackground source={{ uri: e.image }} style={styles.expImg}>
                    <View style={styles.expPill}>
                      <Text style={styles.expName}>{e.name}</Text>
                      <Ionicons name="arrow-forward-circle-outline" size={20} color="#103D30" />
                    </View>
                  </ImageBackground>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
          {/* Personalised panel */}
          <View style={styles.personalPanel}>
            <View style={styles.personalCopy}>
              <Text style={styles.personalTitle}>{user ? 'Trips picked for you' : 'Not sure where to go?'}</Text>
              <Text style={styles.personalSubtitle}>{user ? `Welcome back, ${user.name.split(' ')[0]}. Your next story is waiting.` : 'Choose a travel mood and we\u2019ll help you find a place to start.'}</Text>
              <View style={[styles.preferenceRow, user && styles.preferenceRowSingleLine]}>
                {(user ? ['Surprise me', 'Save a place'] : ['Relax', 'Explore', 'Reconnect']).map((preference, index) => {
                  const dark = index === 0 || tripPreference === preference;
                  return (
                    <TouchableOpacity key={preference} style={[styles.preferenceChip, dark && styles.preferenceChipActive]} onPress={() => {
                      setTripPreference(preference);
                      if (preference === 'Save a place') router.push('/(tabs)/wishlist');
                      if (preference === 'Surprise me') router.navigate('/(tabs)/explore/packages');
                    }}>
                      {preference === 'Save a place' ? <Ionicons name="heart-outline" size={18} color="#103D30" /> : null}
                      <Text style={[styles.preferenceText, dark && styles.preferenceTextActive]}>{preference}</Text>
                      {preference === 'Surprise me' ? <Ionicons name="arrow-forward" size={16} color={Colors.white} /> : null}
                    </TouchableOpacity>
                  );
                })}
                {!user ? (
                  <TouchableOpacity onPress={() => router.push('/login')} style={styles.signInLink}>
                    <Text style={styles.signInText}>Sign in for picks</Text>
                    <Ionicons name="arrow-forward" size={15} color={Colors.primary} />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          </View>

          {/* Trust strip */}
          <View style={styles.trustStrip}>
            <View style={styles.trustItem}><View style={styles.trustIcon}><Ionicons name="shield-checkmark" size={20} color="#000000" /></View><View style={styles.trustCopy}><Text style={styles.trustTitle} numberOfLines={2}>Secure bookings</Text><Text style={styles.trustSubtitle} numberOfLines={2}>Your trip, our priority</Text></View></View>
            <View style={styles.trustDivider} />
            <View style={styles.trustItem}><View style={styles.trustIcon}><Ionicons name="pricetag-outline" size={20} color="#000000" /></View><View style={styles.trustCopy}><Text style={styles.trustTitle} numberOfLines={2}>Transparent pricing</Text><Text style={styles.trustSubtitle} numberOfLines={2}>No hidden charges</Text></View></View>
            <View style={styles.trustDivider} />
            <View style={styles.trustItem}><View style={styles.trustIcon}><Ionicons name="headset-outline" size={20} color="#000000" /></View><View style={styles.trustCopy}><Text style={styles.trustTitle} numberOfLines={2}>Travel support</Text><Text style={styles.trustSubtitle} numberOfLines={2}>We’re here, 24/7</Text></View></View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const SOFT_GREEN = Colors.surfaceMuted;
const SHADOW = Ui.shadow;

const styles = StyleSheet.create({
  quickSearchRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7, marginTop: 14 },
  quickSearchLabel: { color: Colors.onDarkMuted, fontFamily: LATO.black, fontSize: TextSize.micro, letterSpacing: 1 },
  quickSearchChip: { minHeight: 30, justifyContent: 'center', paddingHorizontal: 11, borderRadius: 16, backgroundColor: Colors.onDarkSurface, borderWidth: 1, borderColor: Colors.onDarkBorder },
  quickSearchText: { color: Colors.white, fontFamily: LATO.bold, fontSize: TextSize.micro },
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  container: { flex: 1 },
  pageContent: { paddingBottom: 28 },
  pageWidth: { width: '100%', maxWidth: 1380, alignSelf: 'center' },

  // Hero: rounded photo card with the search card overlapping its bottom edge
  heroWrap: { paddingHorizontal: 10, paddingTop: 10 },
  hero: { width: '100%', aspectRatio: 1.7, borderRadius: 24, overflow: 'hidden', backgroundColor: Colors.border },
  heroImg: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },

  // Search
  popularHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Ui.space.page, marginTop: 18, marginBottom: 10 },
  popularTitle: { fontFamily: LATO.bold, fontSize: TextSize.title, color: Colors.textDark },
  popularViewAll: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  popularRow: { gap: 8, paddingHorizontal: Ui.space.page, alignItems: 'center', paddingBottom: 4 },
  popChip: { minHeight: 28, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  popChipOn: { backgroundColor: '#103D30', borderColor: '#103D30' },
  popChipText: { fontFamily: LATO.regular, fontSize: TextSize.caption, color: Colors.textDark },
  popChipTextOn: { color: Colors.white },
  searchStrip: { ...Ui.card, marginHorizontal: 10, marginTop: -98, padding: 10, borderRadius: 18, zIndex: 5, ...SHADOW },
  searchPill: { minHeight: 46, paddingLeft: 14, paddingRight: 5, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 23, backgroundColor: '#F7F9F7', borderWidth: 1, borderColor: Colors.border },
  searchText: { flex: 1, minWidth: 0, color: Colors.textDark, fontFamily: LATO.regular, fontSize: TextSize.body, paddingVertical: 8 },
  clearSearch: { padding: 4 },
  filterCircle: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 19, backgroundColor: Colors.primary },
  filterCircleActive: { backgroundColor: Colors.primaryDark },
  filterBadge: { position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: Colors.accent, borderWidth: 2, borderColor: Colors.surface },
  filterBadgeText: { color: Colors.primaryDark, fontFamily: LATO.black, fontSize: TextSize.micro },
  dropPanel: { ...Ui.card, marginTop: 10, padding: Ui.space.card, borderRadius: Ui.radius.card, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, ...SHADOW },
  dropHeading: { color: Colors.textLight, fontFamily: LATO.black, fontSize: TextSize.bodyLarge, marginBottom: 4 },
  suggestionRow: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: Colors.border },
  suggestionRowLast: { borderBottomWidth: 0 },
  suggestionText: { flex: 1, color: Colors.textDark, fontFamily: LATO.bold, fontSize: TextSize.bodyLarge },
  noSuggestions: { color: Colors.textLight, fontFamily: LATO.regular, fontSize: TextSize.body, paddingVertical: 10 },
  filterGroup: { gap: 8, marginBottom: 12 },
  filterLabel: { color: Colors.textDark, fontFamily: LATO.black, fontSize: TextSize.body, textTransform: 'capitalize' },
  filterOptions: { gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 9, borderWidth: 1, borderColor: Colors.border, borderRadius: 20, backgroundColor: Colors.background },
  filterChipSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterChipText: { color: Colors.textDark, fontFamily: LATO.bold, fontSize: TextSize.body },
  filterChipTextSelected: { color: Colors.white },
  filterActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  resetText: { color: Colors.textLight, fontFamily: LATO.black, fontSize: TextSize.body, padding: 6 },
  applyButton: { minHeight: 44,  paddingHorizontal: 18, paddingVertical: 11, borderRadius: Ui.radius.control, backgroundColor: Colors.primary },
  applyText: { color: Colors.white, fontFamily: LATO.black, fontSize: TextSize.body },

  // Travel styles sit inside the search card and scroll on a single row.
  travelStyleScroller: { marginTop: 10 },
  travelStyleScroll: { gap: 10, alignItems: 'center', paddingRight: 4 },
  travelStyleItem: { width: 58, alignItems: 'center', gap: 3 },
  travelStyleIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.borderStrong },
  travelStyleIconSelected: { backgroundColor: Colors.accentSoft, borderColor: Colors.accent },
  travelStyleText: { color: Colors.textDark, fontFamily: LATO.regular, fontSize: TextSize.micro, textAlign: 'center' },
  travelStyleTextSelected: { fontFamily: LATO.bold },
  popInCard: { marginTop: 10 },
  popRow: { gap: 8, alignItems: 'center', paddingRight: 8 },
  expRow: { gap: 8, paddingHorizontal: 10 },
  expCard: { width: 132, height: 138, borderRadius: 14, overflow: 'hidden', backgroundColor: Colors.surfaceMuted },
  expImg: { flex: 1, justifyContent: 'flex-end', padding: 6 },
  expPill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 11, backgroundColor: Colors.white },
  expName: { fontFamily: LATO.bold, fontSize: 11, color: Colors.textDark },
  // Sections
  section: { paddingTop: 16 },
  sectionHeading: { paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  sectionTitle: { color: '#000000', fontFamily: LATO.black, fontSize: TextSize.title },
  linkText: { color: '#1E8E3E', fontFamily: LATO.black, fontSize: TextSize.body },

  // Destinations
  destinationRow: { paddingHorizontal: 10, gap: 8 },
  destinationCard: { width: 132, height: 138, borderRadius: 14, overflow: 'hidden', backgroundColor: Colors.surfaceMuted, ...SHADOW },
  destinationImage: { flex: 1, justifyContent: 'space-between', padding: 8 },
  destinationImageStyle: { borderRadius: 14 },
  destinationShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(12,48,38,0.22)' },
  saveButton: { alignSelf: 'flex-end', width: 26, height: 26, borderRadius: 13, backgroundColor: Colors.white, alignItems: 'center', justifyContent: 'center' },
  destinationCountry: { color: Colors.white, fontFamily: LATO.bold, fontSize: 10 },
  destinationName: { color: Colors.white, fontFamily: LATO.black, fontSize: TextSize.title, marginTop: 0 },
  destinationPrice: { color: Colors.white, fontFamily: LATO.bold, fontSize: 10, lineHeight: 13, marginTop: 1 },

  // Active filters
  activeFilters: { paddingHorizontal: 16, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 12 },
  activeFilter: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: Colors.primary, borderRadius: 18, backgroundColor: SOFT_GREEN },
  activeFilterText: { color: Colors.primaryDark, fontFamily: LATO.black, fontSize: TextSize.body, textTransform: 'capitalize' },
  clearAll: { paddingHorizontal: 6, paddingVertical: 6 },

  // Packages
  packageRow: { paddingHorizontal: 10, gap: 12 },
  packageCard: { ...Ui.card, width: 264, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong, borderRadius: Ui.radius.card, overflow: 'hidden', ...SHADOW },
  packageImage: { height: 130, justifyContent: 'space-between', flexDirection: 'row', alignItems: 'flex-start', padding: 10 },
  packageImageStyle: { borderTopLeftRadius: 19, borderTopRightRadius: 19 },
  packageBadge: { overflow: 'hidden', color: Colors.primaryDark, backgroundColor: Colors.accent, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9, fontFamily: LATO.black, fontSize: TextSize.micro },
  packageRating: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.strongOverlay, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 13 },
  packageRatingText: { color: Colors.white, fontFamily: LATO.black, fontSize: TextSize.caption },
  packageBody: { padding: 14 },
  packageTitle: { color: Colors.primaryDark, fontFamily: LATO.black, fontSize: TextSize.bodyLarge, lineHeight: 21 },
  packageMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  packageDuration: { color: Colors.textLight, fontFamily: LATO.regular, fontSize: TextSize.body },
  packageBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.border },
  priceLabel: { color: Colors.textLight, fontFamily: LATO.bold, fontSize: TextSize.micro },
  packagePrice: { color: Colors.primary, fontFamily: LATO.black, fontSize: TextSize.title, marginTop: 1 },
  packageArrow: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: Colors.primary },

  emptyState: { marginHorizontal: Ui.space.page, padding: 20, alignItems: 'flex-start', gap: 12, borderRadius: 18, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  emptyStateText: { color: Colors.textLight, fontFamily: LATO.regular, fontSize: TextSize.body, lineHeight: 20 },
  emptyButton: { minHeight: 44,  paddingHorizontal: 16, paddingVertical: 10, borderRadius: Ui.radius.control, backgroundColor: Colors.primary },

  // Personal panel
  personalPanel: { marginTop: 24, marginHorizontal: Ui.space.page, padding: 16, borderRadius: 22, overflow: 'hidden', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  personalBg: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  personalCopy: { minWidth: 0 },
  personalTitle: { color: Colors.primaryDark, fontFamily: LATO.bold, fontSize: 15, lineHeight: 19 },
  personalSubtitle: { color: Colors.primaryDark, fontFamily: LATO.regular, fontSize: 11, lineHeight: 15, marginTop: 2 },
  preferenceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 8 },
  preferenceRowSingleLine: { flexWrap: 'nowrap' },
  preferenceChip: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: Colors.white },
  trustIcon: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' },
  trustDivider: { width: 1, alignSelf: 'stretch', backgroundColor: Colors.border },
  preferenceChipActive: { backgroundColor: '#103D30' },
  preferenceText: { color: Colors.primaryDark, fontFamily: LATO.bold, fontSize: 12 },
  preferenceTextActive: { color: Colors.white },
  signInLink: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 6, paddingVertical: 8 },
  signInText: { color: Colors.primary, fontFamily: LATO.black, fontSize: TextSize.body },

  // Trust strip
  trustStrip: { marginTop: 12, marginHorizontal: Ui.space.page, paddingVertical: 12, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: Colors.borderStrong },
  trustItem: { flex: 1, minWidth: 0, flexDirection: 'column', alignItems: 'center', gap: 4 },
  trustCopy: { alignSelf: 'stretch', minWidth: 0, alignItems: 'center' },
  trustTitle: { color: Colors.primaryDark, fontFamily: LATO.bold, fontSize: 11, textAlign: 'center', lineHeight: 15 },
  trustSubtitle: { color: Colors.textLight, fontFamily: LATO.regular, fontSize: 9, textAlign: 'center', lineHeight: 13, marginTop: 1 },
});