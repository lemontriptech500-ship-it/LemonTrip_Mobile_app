import { useAppLanguage } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { TextSize } from '@/constants/typography';
import { Text } from '@/components/ui/Text';
import { AppScreen } from '@/components/AppScreen';
import { Colors } from '@/constants/colors';
import type { Offer } from '@/data/mock/offers';
import type { BlogPost, Destination, TravelPackage } from '@/types/content';
import { getUser, useAuth } from '@/utils/authStore';
import { useContentItems } from '@/utils/contentApi';
import { getOfferValidity, loadOffers } from '@/utils/offerApi';
import { isInWishlist, toggleWishlist, useWishlist } from '@/utils/wishlistStore';
import { getPackageGallery } from '@/data/packageImages';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import LottieView, { type AnimationObject } from 'lottie-react-native';
import { useEffect, useState } from 'react';
import { Animated, Image, ImageBackground, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
type ServiceItem = {
  label: string;
  icon: IconName;
  /** Optional artwork that replaces the vector icon. */
  image?: number;
  /** Optional Lottie animation; takes priority over image. */
  animation?: AnimationObject;
  /** Optical size adjustment for the artwork (1 = default 52px). */
  imageScale?: number;
  route: Parameters<typeof router.push>[0];
};
type QuickAction = { label: string; icon: IconName; route: Parameters<typeof router.push>[0] };

// Colour artwork used for the service tabs (files live in assets/images).
const FLIGHT_ANIMATION = require('../../../assets/images/flight-drive.json');
const HOTEL_ICON = require('../../../assets/images/Isometric Green-and-White Hotel Icon.png');
const PACKAGE_ANIMATION = require('../../../assets/images/holiday-packages.json');
const TRAIN_ANIMATION = require('../../../assets/images/train-drive.json');
const BUS_ICON = require('../../../assets/images/2.png');
// Looping "bus driving in place" animation for the Buses tab.
const BUS_ANIMATION = require('../../../assets/images/bus-drive.json');
const VISA_ICON = require('../../../assets/images/Passport and Visa Approval Icon.png');
const HERO_IMAGE = require('../../../assets/images/Modern Coach Bus by a Grand Mosque.png');
const HERO_ASPECT_RATIO = 1969 / 799;
const SEARCH_PROMPTS = [
  'Where do you want to go?',
  'Explore dreamy beaches',
  'Find your mountain escape',
  'Discover a new city',
  'Plan your next getaway',
];
const AI_CARD_HEIGHT = 128;
// How much to dim the hero photo: 0 = original, 0.3 = noticeably darker.
const HERO_DIM = 0.3;
// The photo fills the whole hero (resizeMode "cover"). Taller HERO_HEIGHT = less cropping/zoom.
// If it still looks too zoomed, raise HERO_HEIGHT; the search card overlaps the bottom HERO_OVERLAP px.
const HERO_HEIGHT = 250;
const HERO_OVERLAP = 22;
// App logo shown at the top-left of the hero, before the location.
const APP_LOGO = require('../../../assets/images/Trip_logo_only.png');
// Script font from the design; the file lives in assets/fonts and is loaded in app/_layout.tsx.
const SCRIPT_FONT = 'Italianno';
// Lato (static weights, loaded in app/_layout.tsx) for all other text on this screen.
const INTER = { regular: 'Lato-Regular', medium: 'Lato-Regular', semibold: 'Lato-Bold', bold: 'Lato-Bold', extrabold: 'Lato-Black' } as const;

// The six booking tabs shown inside the search card.
// Change imageScale to make a single icon bigger (> 1) or smaller (< 1).
const services: ServiceItem[] = [
{
  label: 'Flights',
  icon: 'airplane-outline',
  animation: FLIGHT_ANIMATION,
  imageScale: 0.8,
  route: '/(tabs)/explore/flights'
},  { label: 'Hotels', icon: 'bed-outline', image: HOTEL_ICON, imageScale: 1.15, route: '/(tabs)/explore/hotels' },
{
  label: 'Packages',
  icon: 'layers-outline',
  animation: PACKAGE_ANIMATION,
  imageScale: 1.15,
  route: '/packages'
},{
  label: 'Trains',
  icon: 'train-outline',
  animation: TRAIN_ANIMATION,
  route: '/(tabs)/explore/trains'
},  { label: 'Buses', icon: 'bus-outline', image: BUS_ICON, animation: BUS_ANIMATION, route: '/(tabs)/explore/buses' },
  { label: 'Visa', icon: 'id-card-outline', image: VISA_ICON, route: '/(tabs)/explore/visa' },
];
const quickActions: QuickAction[] = [
  { label: 'Offers', icon: 'pricetag-outline', route: '/offers' },
  { label: 'Saved Places', icon: 'heart-outline', route: '/(tabs)/wishlist' },
  { label: 'Travel Stories', icon: 'document-text-outline', route: '/blog' },
  { label: 'Trip Cart', icon: 'cart-outline', route: '/cart' },
  { label: 'Help', icon: 'headset-outline', route: '/help' },
];
const packageInclusions: { label: string; icon: IconName }[] = [
  { label: 'Flights', icon: 'airplane-outline' },
  { label: 'Hotels', icon: 'business-outline' },
  { label: 'Transfers', icon: 'car-outline' },
];
const promises: { label: string; icon: IconName }[] = [
  { label: 'Best Price\nGuarantee', icon: 'ribbon-outline' },
  { label: 'Verified\nPartners', icon: 'shield-checkmark-outline' },
  { label: '24/7\nSupport', icon: 'headset-outline' },
  { label: 'Safe & Secure\nPayments', icon: 'card-outline' },
];
// Same destination data the Explore screen uses (country labels + built-in fallback list).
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
// Same "Top experiences" tiles as Explore (fixed photos, so they always show).
const TOP_EXPERIENCES = [
  { name: 'Beaches', filter: 'Beach', image: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=900&q=88' },
  { name: 'Adventure', filter: 'Adventure', image: 'https://images.unsplash.com/photo-1595815771614-ade9d652a65d?w=900&q=88' },
  { name: 'Luxury', filter: 'Luxury', image: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=900&q=88' },
];

function badgeColor(badge?: string) {
  const key = (badge ?? '').toLowerCase();
  if (key.includes('trend')) return '#F2765A';
  if (key.includes('new')) return '#2F6FD6';
  return Colors.primaryDark;
}

// "5 Days 4 Nights" -> { days: '5 Days', nights: '4 Nights' }; anything else is shown as-is.
function parseDuration(duration?: string) {
  const match = duration?.match(/(\d+\s*days?)\D*(\d+\s*nights?)/i);
  return match ? { days: match[1], nights: match[2] } : { days: duration ?? '', nights: '' };
}

function SectionHeader({ title, subtitle, action, onPress }: { title: string; subtitle?: string; action: string; onPress: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionHeaderCopy}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
      <TouchableOpacity accessibilityRole="button" onPress={onPress} style={styles.linkRow} hitSlop={8}>
        <Text style={styles.linkText}>{action}</Text>
        <Ionicons name="chevron-forward" size={14} color="#1E8E3E" />
      </TouchableOpacity>
    </View>
  );
}

export default function HomeScreen() {
  useAppLanguage();
  const insets = useSafeAreaInsets();
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchPromptIndex, setSearchPromptIndex] = useState(0);
  const [searchPromptOffset] = useState(() => new Animated.Value(0));
  useWishlist();
  const user = useAuth();
  const [offers, setOffers] = useState<Offer[]>([]);
  const { items: travelPackages } = useContentItems<TravelPackage>('package');
  const { items: blogPosts } = useContentItems<BlogPost>('blog');
  const { items: destinations } = useContentItems<Destination>('destination');

  useEffect(() => {
    let mounted = true;
    let timer: ReturnType<typeof setTimeout>;
    const scheduleTransition = () => {
      timer = setTimeout(() => {
        Animated.timing(searchPromptOffset, {
          toValue: -22,
          duration: 220,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (!finished || !mounted) return;
          setSearchPromptIndex((index) => (index + 1) % SEARCH_PROMPTS.length);
          searchPromptOffset.setValue(22);
          Animated.timing(searchPromptOffset, {
            toValue: 0,
            duration: 260,
            useNativeDriver: true,
          }).start(({ finished: entered }) => {
            if (entered && mounted) scheduleTransition();
          });
        });
      }, 3000);
    };

    scheduleTransition();
    return () => {
      mounted = false;
      clearTimeout(timer);
      searchPromptOffset.stopAnimation();
    };
  }, [searchPromptOffset]);

  useEffect(() => {
    let mounted = true;
    loadOffers()
      .then(({ offers: loadedOffers, source }) => {
        if (!mounted) return;
        setOffers(source === 'demo' ? loadedOffers : loadedOffers.filter((offer) => getOfferValidity(offer.validUntil) === 'active'));
      })
      .catch(() => {
        if (mounted) setOffers([]);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const { width: windowWidth } = useWindowDimensions();
  // Size the hero from the photo's own aspect ratio so the whole picture fits the width exactly (no crop, no blue gaps).
  const heroWidth = Math.min(windowWidth, 784);
  const heroHeight = Math.round(heroWidth / HERO_ASPECT_RATIO);
  const promiseContentWidth = Math.min(windowWidth, 784) - 32;
  // Phones show the four promises as a 2x2 grid; wider screens show them in one row.
  const promiseTileWidth = Math.floor(windowWidth >= 600 ? (promiseContentWidth - 30) / 4 : (promiseContentWidth - 10) / 2);

  const handleNotifications = () => router.push(getUser() ? '/manage/notifications' : '/login');

  const visibleDestinations = (destinations.length ? destinations : featuredDestinations).slice(0, 6);
  const visiblePackages = travelPackages.slice(0, 4);
  const forYouOffers = offers.slice(0, 4);
  const visibleStories = blogPosts.slice(0, 3);
  return (
    <AppScreen edges={[]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.page}>
        {/* Hero */}
        <View style={[styles.hero, { paddingTop: insets.top + 5, height: heroHeight }]}>
          <Image source={HERO_IMAGE} style={[styles.heroImage, { width: heroWidth, height: heroHeight }]} resizeMode="cover" />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(4,20,15,${HERO_DIM})` }]} />
          <LinearGradient colors={['rgba(8,30,24,0.62)', 'rgba(8,30,24,0.05)', 'rgba(8,30,24,0.28)']} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
          <View style={styles.heroTop}>
            <Image source={APP_LOGO} style={styles.heroLogoMark} resizeMode="contain" accessibilityLabel="LemonTrip" />
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Change your departure city" style={styles.locationRow} onPress={() => router.push('/(tabs)/explore/flights')}>
              <Ionicons name="location-sharp" size={20} color="#FFFFFF" />
              <Text style={styles.locationText}>New Delhi, IN</Text>
              <Ionicons name="chevron-down" size={14} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={styles.heroBrand}>
              {/* <Image source={require('../../../assets/images/web_logo_news.png')} style={styles.heroLogo} resizeMode="contain" accessibilityLabel="LemonTrip — Travel smarter. Travel better." /> */}
            </View>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Notifications" onPress={handleNotifications} style={styles.bellButton}>
              <Ionicons name="notifications-outline" size={22} color="#FFFFFF" />
              <View style={styles.bellDot} />
            </TouchableOpacity>
          </View>
          <View style={styles.heroCopy}>
            {/* <Text style={styles.heroTitle}>Your next{'\n'}adventure{'\n'}starts here</Text> */}
            {/* <Text style={styles.heroSub}>Discover amazing destinations{'\n'}at the best prices.</Text> */}
          </View>
          <View style={styles.heroDots}>
            {/* <View style={[styles.dot, styles.dotActive]} /> */}
            {/* <View style={styles.dot} /> */}
            {/* <View style={styles.dot} /> */}
          </View>
        </View>

        {/* Search card */}
        <View style={styles.searchWrap}>
          <View style={styles.homeSearch}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Search destinations"
              onPress={() => router.push('/(tabs)/explore')}
              style={styles.homeSearchInput}>
              <Ionicons name="search-outline" size={20} color={Colors.primaryDark} />
              <View style={styles.searchPromptClip}>
                <Animated.View style={[styles.searchPromptTrack, { transform: [{ translateY: searchPromptOffset }] }]}>
                  <Text numberOfLines={1} style={styles.homeSearchPlaceholder}>
                    {SEARCH_PROMPTS[searchPromptIndex]}
                  </Text>
                </Animated.View>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Explore destinations"
              onPress={() => router.push('/(tabs)/explore')}
              style={styles.homeSearchButton}>
              <Text style={styles.homeSearchButtonText}>Explore</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.searchCard}>
          <View style={styles.serviceTabs}>
            {services.map((item) => {
              return (
                <TouchableOpacity
                  key={item.label}
                  activeOpacity={0.85}
                  style={styles.serviceTab}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${item.label}`}
                  onPress={() => router.push(item.route)}>
                  {item.animation ? (
                    <LottieView
                      source={item.animation}
                      autoPlay
                      loop
                      resizeMode="contain"
                      style={[styles.serviceTabImage, { transform: [{ scale: item.imageScale ?? 1 }] }]}
                    />
                  ) : item.image ? (
                    <Image
                      source={item.image}
                      resizeMode="contain"
                      accessible={false}
                      style={[styles.serviceTabImage, { transform: [{ scale: item.imageScale ?? 1 }] }]}
                    />
                  ) : (
                    <Ionicons name={item.icon} size={42} color={Colors.primaryDark} />
                  )}
                  <Text numberOfLines={1} style={styles.serviceTabLabel}>{item.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Expander sits right after the search button; opening it extends the card downward */}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={moreOpen ? 'Hide offers, saved places and shortcuts' : 'Show offers, saved places and shortcuts'}
            accessibilityState={{ expanded: moreOpen }}
            activeOpacity={0.8}
            onPress={() => setMoreOpen((open) => !open)}
            style={styles.expander}>
            <Ionicons name={moreOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#000000" />
          </TouchableOpacity>

          {moreOpen ? (
            <View style={styles.quickGrid}>
              {quickActions.map((item) => (
                <TouchableOpacity key={item.label} accessibilityRole="button" accessibilityLabel={item.label} style={styles.quickItem} activeOpacity={0.8} onPress={() => router.push(item.route)}>
                  <View style={styles.quickIcon}>
                    <Ionicons name={item.icon} size={24} color={Colors.primaryDark} />
                  </View>
                  <Text numberOfLines={2} style={styles.quickLabel}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
          </View>
        </View>

        {/* Trending destinations */}
        <View style={styles.section}>
          <SectionHeader title="Trending destinations" action="See all" onPress={() => router.push('/destinations')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
            {visibleDestinations.map((item) => {
              const saved = isInWishlist(item.id);
              return (
                <TouchableOpacity key={item.id} style={styles.destCard} activeOpacity={0.9} onPress={() => router.push({ pathname: '/destinations/[id]', params: { id: item.id } })}>
                  <ImageBackground source={{ uri: item.image }} style={styles.destImage} imageStyle={styles.destImageStyle}>
                    <View style={styles.destShade} />
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={saved ? `Remove ${item.name} from wishlist` : `Add ${item.name} to wishlist`}
                      style={styles.saveButton}
                      onPress={() => toggleWishlist({ id: item.id, name: item.name, image: item.image, price: item.priceFrom, category: 'Destinations', location: item.name })}>
                      <Ionicons name={saved ? 'heart' : 'heart-outline'} size={20} color={saved ? Colors.error : Colors.primaryDark} />
                    </TouchableOpacity>
                    <View>
                      <Text style={styles.destCountry}>{destinationCountries[item.id] ?? 'Explore'}</Text>
                      <Text style={styles.destName}>{item.name}</Text>
                    </View>
                  </ImageBackground>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Top experiences */}
        <View style={styles.section}>
          <SectionHeader title="Top experiences" action="See all" onPress={() => router.navigate('/(tabs)/explore/packages')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
            {TOP_EXPERIENCES.map((e) => (
              <TouchableOpacity key={e.name} accessibilityRole="button" accessibilityLabel={`${e.name} experiences`} activeOpacity={0.9} onPress={() => router.navigate('/(tabs)/explore')} style={styles.expCard}>
                <ImageBackground source={{ uri: e.image }} style={styles.expImg}>
                  <View style={styles.expOverlayRow}>
                    <Text style={styles.expLabel}>{e.name}</Text>
                    <View style={styles.expArrow}><Ionicons name="arrow-forward" size={14} color="#000000" /></View>
                  </View>
                </ImageBackground>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Handpicked journeys */}
        <View style={styles.section}>
          <SectionHeader title="Handpicked journeys" action="All journeys" onPress={() => router.push('/packages')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
            {visiblePackages.map((travelPackage) => {
              const { days, nights } = parseDuration(travelPackage.duration);
              const price = travelPackage.price.replace(/\s*\/\s*person/i, '');
              return (
                <TouchableOpacity key={travelPackage.id} style={styles.pkgCard} onPress={() => router.push(`/packages/${travelPackage.id}`)} activeOpacity={0.92}>
                  <View>
                    <Image source={{ uri: getPackageGallery(travelPackage.id, travelPackage.title, travelPackage.destination, travelPackage.image, travelPackage.gallery)[0] }} style={styles.pkgImage} />
                    <View style={[styles.pkgBadgePill, { backgroundColor: badgeColor(travelPackage.badge) }]}><Text style={styles.pkgBadgeText}>{travelPackage.badge ?? 'Featured'}</Text></View>
                    <View style={styles.pkgHeart}><Ionicons name="heart-outline" size={17} color={Colors.textDark} /></View>
                  </View>
                  <View style={styles.pkgBody}>
                    <Text style={styles.pkgTitle} numberOfLines={1}>{travelPackage.title}</Text>
                    <View style={styles.pkgDuration}>
                      <Ionicons name="time-outline" size={13} color={Colors.textLight} />
                      <Text style={styles.pkgMeta} numberOfLines={1}>{nights ? `${days}, ${nights}` : days}</Text>
                    </View>
                    <View style={styles.pkgInclusions}>
                      {packageInclusions.map((item) => (
                        <View key={item.label} style={styles.pkgInclusion}>
                          <Ionicons name={item.icon} size={12} color={Colors.textLight} />
                          <Text style={styles.pkgInclusionText} numberOfLines={1}>{item.label}</Text>
                        </View>
                      ))}
                    </View>
                    <View style={styles.pkgPriceRow}>
                      <Text style={styles.pkgFrom}>From <Text style={styles.pkgPrice}>{price}</Text> / person</Text>
                      <View style={styles.pkgArrow}><Ionicons name="arrow-forward" size={16} color="#FFFFFF" /></View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          {!visiblePackages.length ? <Text style={styles.emptyPackages}>Published holiday packages will appear here.</Text> : null}
        </View>

        {/* Offers for you */}
        {forYouOffers.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="Offers for You" action="See all" onPress={() => router.push('/offers')} />
            <OfferRow offers={forYouOffers} height={150} />
          </View>
        ) : null}

        {/* Stories */}
        {visibleStories.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="Travel stories" action="Read all" onPress={() => router.push('/blog')} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
              {visibleStories.map((story) => (
                <TouchableOpacity key={story.id} style={styles.storyCard} onPress={() => router.push(`/blog/${story.id}`)} activeOpacity={0.92}>
                  <Image source={{ uri: story.image }} style={styles.storyImage} />
                  <View style={styles.storyBody}>
                    <Text style={styles.storyCategory} numberOfLines={1}>{story.category}</Text>
                    <Text style={styles.storyTitle} numberOfLines={3}>{story.title}</Text>
                    <Text style={styles.storyMeta} numberOfLines={1}>{story.date} • {story.readingTime || '3 min read'}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* Promises */}
        <View style={styles.section}>
          <SectionHeader title="LemonTrip Promises" action="Learn more" onPress={() => router.push('/help')} />
          <View style={styles.promiseGrid}>
            {promises.map((item) => (
              <View key={item.label} style={[styles.promiseTile, { width: promiseTileWidth }]}>
                <View style={styles.promiseIcon}><Ionicons name={item.icon} size={22} color="#000000" /></View>
                <Text style={styles.promiseTileLabel} numberOfLines={2}>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* AI Trip Planner */}
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="AI Trip Planner. Start planning" activeOpacity={0.92} style={styles.aiShadow} onPress={() => router.push('/ai-planner' as never)}>
          <View style={styles.aiCard}>
            <View style={styles.aiContent}>
              <View style={styles.aiHeader}>
                <View style={styles.aiIcon}><Ionicons name="compass-outline" size={19} color="#000000" /></View>
                <Text style={styles.aiEyebrow} numberOfLines={1}>AI Trip Planner</Text>
                <View style={styles.aiBadge}><Ionicons name="sparkles" size={10} color="#000000" /><Text style={styles.aiBadgeText}>AI Powered</Text></View>
              </View>
              <Text style={styles.aiTitle}>Plan personalized trips in seconds.</Text>
              <Text style={styles.aiSub} numberOfLines={2}>Get AI-powered itineraries, budget suggestions and more.</Text>
            </View>
            <View style={styles.aiGo}>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </View>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </AppScreen>
  );
}

function OfferRow({ offers, height = 156 }: { offers: Offer[]; height?: number }) {
  const { width } = useWindowDimensions();
  // Two cards fit across the screen; further offers scroll sideways.
  const cardWidth = Math.floor((Math.min(width, 784) - 32 - 10) / 2);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow} snapToInterval={cardWidth + 10} decelerationRate="fast">
      {offers.map((offer) => (
        <TouchableOpacity key={offer.id} style={[styles.offerCard, { width: cardWidth, height }]} onPress={() => router.push('/offers')} activeOpacity={0.92}>
          <Image source={{ uri: offer.image }} style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(8,24,40,0.35)', 'rgba(8,24,40,0.02)']} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} pointerEvents="none" />
          <View style={styles.offerBody}>
            <View style={styles.offerPill}>
              <Text style={styles.offerPillText} numberOfLines={1}>{offer.category}</Text>
            </View>
            <View style={styles.offerFooter}>
              <Text style={styles.offerTitle} numberOfLines={3}>{offer.title}</Text>
              <View style={styles.offerArrow}><Ionicons name="arrow-forward" size={16} color={Colors.primaryDark} /></View>
            </View>
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const cardShadow = {
  shadowColor: '#0B1B12',
  shadowOpacity: 0.08,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
} as const;

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: '#FFFFFF' },
  page: { paddingBottom: 30, maxWidth: 784, width: '100%', alignSelf: 'center' },
  // Hero
  hero: { height: HERO_HEIGHT, paddingHorizontal: 16, overflow: 'hidden', borderBottomLeftRadius: 32, borderBottomRightRadius: 32, justifyContent: 'flex-start', backgroundColor: '#4D9EE7' },
  // Image box ends above the search-card overlap so the whole photo stays visible (not zoomed or hidden).
  heroImage: { position: 'absolute', top: 0, left: 0 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  locationText: { color: '#FFFFFF', fontFamily: INTER.bold, fontSize: TextSize.body },
  heroBrand: { flex: 1, alignItems: 'flex-end' },
  heroLogo: { width: 32, height: 38 },
  heroLogoMark: { width: 70, height: 30, marginRight: 10 },
  bellButton: { width: 40, height: 40, marginLeft: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: 'rgba(8,30,24,0.55)' },
  bellDot: { position: 'absolute', top: 10, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF3B30' },
  heroCopy: { marginTop: 18, maxWidth: '80%' },
  heroTitle: { color: '#FFFFFF', fontFamily: INTER.bold, fontSize: 30, lineHeight: 35, textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 } },
  heroScript: { color: '#FFFFFF', fontFamily: SCRIPT_FONT, fontSize: 45, lineHeight: 42, textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 } },
  heroScriptAccent: { color: '#FFFFFF' },
  heroSub: { marginTop: 8, color: '#FFFFFF', fontFamily: INTER.regular, fontSize: TextSize.body, lineHeight: 20, textShadowColor: 'rgba(0,0,0,0.4)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
  heroDots: { position: 'absolute', left: 16, bottom: 66, flexDirection: 'row', gap: 6 },
  dot: { width: 14, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.55)' },
  dotActive: { width: 32, backgroundColor: '#FFFFFF' },

  // Search card
  // Floating search pill straddles the hero's bottom edge; the white card sits behind/below it.
  searchWrap: { zIndex: 2, marginTop: -HERO_OVERLAP - 8 },
  searchCard: { zIndex: 1, marginHorizontal: 8, marginTop: -24, paddingHorizontal: 8, paddingTop: 40, paddingBottom: 12, borderRadius: 26, backgroundColor: '#FFFFFF', ...cardShadow, shadowOpacity: 0.08, elevation: 3 },
  homeSearch: { zIndex: 3, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, paddingLeft: 14, paddingRight: 6, borderRadius: 26, backgroundColor: '#FFFFFF', ...cardShadow, shadowOpacity: 0.14, elevation: 6 },
  homeSearchInput: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchPromptClip: { flex: 1, minWidth: 0, height: 22, justifyContent: 'center', overflow: 'hidden' },
  searchPromptTrack: { width: '100%', height: 22, justifyContent: 'center' },
  homeSearchPlaceholder: { width: '100%', color: Colors.textLight, fontFamily: INTER.regular, fontSize: TextSize.caption, lineHeight: 18, includeFontPadding: false },
  homeSearchButton: { minWidth: 78, minHeight: 36, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, borderRadius: 20, backgroundColor: Colors.primaryDark },
  homeSearchButtonText: { color: '#FFFFFF', fontFamily: INTER.bold, fontSize: TextSize.caption },
  serviceTabs: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  serviceTab: { flexBasis: '31%', flexGrow: 1, minHeight: 78, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 18, borderWidth: 1, borderColor: '#EEF1EE', backgroundColor: '#FFFFFF', paddingHorizontal: 4, paddingVertical: 4, ...cardShadow, shadowOpacity: 0.07, elevation: 2 },
  serviceTabImage: { width: 52, height: 52, marginTop: -6, marginBottom: 0 },
  serviceTabLabel: { color: Colors.textDark, fontFamily: INTER.semibold, fontSize: TextSize.body },

  expander: { alignSelf: 'center', width: 44, height: 28, marginTop: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },

  // Quick actions
  quickGrid: { flexDirection: 'row', flexWrap: 'nowrap', justifyContent: 'space-between', gap: 4, marginTop: 6, paddingVertical: 8, paddingHorizontal: 4, borderRadius: 18 },
  quickItem: { flex: 1, minWidth: 0, minHeight: 72, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 2, borderRadius: 14, borderWidth: 1, borderColor: '#EEF1EE', backgroundColor: '#FFFFFF', ...cardShadow, shadowOpacity: 0.07, elevation: 2 },
  quickIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' },
  quickLabel: { color: Colors.textDark, fontFamily: INTER.medium, fontSize: TextSize.micro, textAlign: 'center' },

  // Sections
  section: { paddingTop: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, paddingHorizontal: 16, marginBottom: 12 },
  sectionHeaderCopy: { flex: 1, minWidth: 0 },
  sectionSubtitle: { marginTop: 2, color: Colors.textLight, fontFamily: INTER.regular, fontSize: TextSize.caption },
  sectionEyebrow: { color: Colors.secondary, fontFamily: INTER.extrabold, fontSize: TextSize.micro, lineHeight: 13, letterSpacing: 1.05, textTransform: 'uppercase' },
  sectionTitle: { color: '#000000', fontFamily: INTER.extrabold, fontSize: TextSize.heading, lineHeight: 25, marginTop: 1 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingTop: 4 },
  linkText: { color: '#1E8E3E', fontFamily: INTER.semibold, fontSize: TextSize.body },
  hRow: { paddingHorizontal: 16, paddingBottom: 8, gap: 10 },
  emptyPackages: { paddingHorizontal: 16, paddingBottom: 8, color: Colors.textLight, fontFamily: INTER.regular, fontSize: TextSize.caption },

  // Offers
  offerCard: { borderRadius: 18, overflow: 'hidden', backgroundColor: Colors.primaryDark, ...cardShadow },
  offerBody: { flex: 1, padding: 10, justifyContent: 'space-between' },
  offerPill: { alignSelf: 'flex-start', maxWidth: '100%', paddingVertical: 5, paddingHorizontal: 11, borderRadius: 12, backgroundColor: 'rgba(228,240,255,0.94)' },
  offerPillText: { color: '#1D3557', fontFamily: INTER.bold, fontSize: 9.5, letterSpacing: 0.5, textTransform: 'uppercase' },
  offerFooter: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 },
  offerTitle: { flex: 1, color: '#FFFFFF', fontFamily: INTER.extrabold, fontSize: TextSize.bodyLarge, lineHeight: 20, textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
  offerArrow: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: '#FFFFFF' },

  // Destinations (same as Explore)
  destCard: { width: 132, height: 138, borderRadius: 14, overflow: 'hidden', backgroundColor: Colors.surfaceMuted, ...cardShadow },
  destImage: { flex: 1, justifyContent: 'flex-end', padding: 8 },
  destImageStyle: { borderRadius: 14 },
  destShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(12,48,38,0.22)' },
  saveButton: { position: 'absolute', top: 8, right: 8, zIndex: 1, width: 26, height: 26, borderRadius: 13, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  destCountry: { color: '#FFFFFF', fontFamily: INTER.semibold, fontSize: 10 },
  destName: { color: '#FFFFFF', fontFamily: INTER.extrabold, fontSize: 16 },

  // Top experiences (same as Explore)
  expCard: { width: 132, height: 138, borderRadius: 14, overflow: 'hidden', backgroundColor: Colors.surfaceMuted },
  expImg: { flex: 1, justifyContent: 'flex-end', padding: 8 },
  expOverlayRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  expLabel: { fontFamily: INTER.extrabold, fontSize: 16, color: Colors.white, textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 5, textShadowOffset: { width: 0, height: 1 } },
  expArrow: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: Colors.white },

  // Packages
  pkgCard: { width: 204, overflow: 'hidden', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong, borderRadius: 18, ...cardShadow, shadowOpacity: 0.035, elevation: 1 },
  pkgImage: { width: '100%', height: 104, backgroundColor: Colors.surfaceMuted },
  pkgBadgePill: { position: 'absolute', top: 8, left: 8, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12 },
  pkgBadgeText: { color: '#FFFFFF', fontFamily: INTER.bold, fontSize: TextSize.micro },
  pkgHeart: { position: 'absolute', top: 8, right: 8, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.95)', alignItems: 'center', justifyContent: 'center' },
  pkgBody: { padding: 12 },
  pkgTitle: { color: Colors.textDark, fontFamily: INTER.extrabold, fontSize: TextSize.body },
  pkgDuration: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5 },
  pkgMeta: { flex: 1, color: Colors.textLight, fontFamily: INTER.regular, fontSize: TextSize.caption },
  pkgInclusions: { flexDirection: 'row', justifyContent: 'space-between', gap: 4, marginTop: 8 },
  pkgInclusion: { flexDirection: 'row', alignItems: 'center', gap: 3, flexShrink: 1 },
  pkgInclusionText: { color: Colors.textLight, fontFamily: INTER.regular, fontSize: 10 },
  pkgPriceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 10 },
  pkgFrom: { flex: 1, color: Colors.textLight, fontFamily: INTER.regular, fontSize: 10 },
  pkgPrice: { color: Colors.textDark, fontFamily: INTER.extrabold, fontSize: TextSize.body },
  pkgArrow: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primaryDark, alignItems: 'center', justifyContent: 'center' },

  // Promises
  promiseGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16 },
  promiseTile: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 10, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong, ...cardShadow, shadowOpacity: 0.035, elevation: 1 },
  promiseIcon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 21, backgroundColor: 'transparent' },
  promiseTileLabel: { flex: 1, color: Colors.textDark, fontFamily: INTER.medium, fontSize: 12, lineHeight: 16 },

  // Stories
  storyCard: { width: 292, height: 112, flexDirection: 'row', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong, borderRadius: 14, overflow: 'hidden', ...cardShadow, shadowOpacity: 0.035, elevation: 1 },
  storyImage: { width: 98, alignSelf: 'stretch', backgroundColor: Colors.surfaceMuted },
  storyBody: { flex: 1, minWidth: 0, padding: 10, justifyContent: 'center' },
  storyCategory: { color: Colors.textLight, fontFamily: INTER.bold, fontSize: 9.5, letterSpacing: 0.6, textTransform: 'uppercase' },
  storyTitle: { color: Colors.textDark, fontFamily: INTER.extrabold, fontSize: TextSize.caption, marginTop: 3, lineHeight: 17 },
  storyMeta: { marginTop: 5, color: Colors.textLight, fontFamily: INTER.regular, fontSize: TextSize.micro },

  // AI planner
  aiShadow: { marginHorizontal: 16, marginTop: 24, borderRadius: 18, ...cardShadow, shadowOpacity: 0.14 },
  aiCard: { overflow: 'hidden', height: AI_CARD_HEIGHT, justifyContent: 'center', borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  aiContent: { padding: 12, maxWidth: '68%' },
  aiHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  aiIcon: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong },
  aiEyebrow: { flexShrink: 1, color: '#000000', fontFamily: INTER.extrabold, fontSize: TextSize.caption },
  aiBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: 3, paddingHorizontal: 7, borderRadius: 9, backgroundColor: Colors.surfaceMuted },
  aiBadgeText: { color: '#000000', fontFamily: INTER.bold, fontSize: 9 },
  aiTitle: { marginTop: 7, color: '#000000', fontFamily: INTER.extrabold, fontSize: 15, lineHeight: 19 },
  aiSub: { marginTop: 3, color: '#2F403A', fontFamily: INTER.regular, fontSize: 10.5, lineHeight: 14 },
  aiGo: { position: 'absolute', right: 12, top: 12, width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 19, backgroundColor: Colors.primaryDark, borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
});