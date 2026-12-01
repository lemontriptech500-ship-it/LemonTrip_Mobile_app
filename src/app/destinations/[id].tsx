import { useAppLanguage } from '@/utils/intl';
import { useClientReady } from '@/utils/useClientReady';
import { Text } from '@/components/ui/Text';
import { AppScreen } from '@/components/AppScreen';
import { ServiceTopBar } from '@/components/ui/ServiceHeader';
import { SupportButton, SupportCard, SupportHeading, SupportItem } from '@/components/support/SupportKit';
import { destinationIdeas } from '@/data/mock/destinations';
import { getPackageGallery } from '@/data/packageImages';
import { travelServices } from '@/constants/navigation';
import { Colors } from '@/constants/colors';
import type { Destination, TravelPackage } from '@/types/content';
import { useContentItems } from '@/utils/contentApi';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, View, type ImageSourcePropType } from 'react-native';

const CARD_STYLE = { marginHorizontal: 0, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong };
const KASHMIR_IMAGES: ImageSourcePropType[] = [
  require('../../../assets/images/Pahalgam.jpg'),
  require('../../../assets/images/Winter season, Gulmarg is a town, a hill station, a popular tourist & skiing destination, Kashmir, India.jpg'),
  require('../../../assets/images/View of Shikara boats and houseboats on Dal Lake, Srinagar, Jammu and Kashmir, India.jpg'),
];

function getImageIdentity(uri: string) {
  const unsplashPhoto = /photo-\d+-[a-z0-9]+/i.exec(uri)?.[0];
  return unsplashPhoto ? unsplashPhoto.toLowerCase() : uri.split('?')[0].replace(/\/+$/, '').toLowerCase();
}

export default function DestinationScreen() {
  useAppLanguage();
  const { id } = useLocalSearchParams<{ id: string }>();
  const hydrated = useClientReady();
  const { items, loading } = useContentItems<Destination>('destination');
  const { items: packages } = useContentItems<TravelPackage>('package');
  const destination = hydrated ? (items.find((item) => item.id === id) ?? destinationIdeas.find((item) => item.id === id)) : undefined;
  const matching = destination ? packages.filter((item) => `${item.destination ?? ''} ${item.title}`.toLowerCase().includes(destination.name.toLowerCase())) : [];
  const packageGallery = matching.flatMap((item) => getPackageGallery(item.id, item.title, item.destination, item.image, item.gallery));
  const destinationGallery = destination
    ? [...new Map([destination.image, ...packageGallery].map((uri) => [getImageIdentity(uri), uri])).values()]
    : [];
  const heroImages: ImageSourcePropType[] = destination?.id.toLowerCase() === 'kashmir'
    ? [{ uri: destination.image }, ...KASHMIR_IMAGES]
    : destination
      ? destinationGallery.map((uri) => ({ uri }))
      : [];
  const [activeHeroImage, setActiveHeroImage] = useState(0);

  useEffect(() => {
    if (heroImages.length < 2) {
      setActiveHeroImage(0);
      return;
    }

    const timer = setInterval(() => {
      setActiveHeroImage((index) => (index + 1) % heroImages.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [heroImages.length, id]);

  return (
    <AppScreen headerTone="light" lato>
      <View style={styles.screen}>
        <ServiceTopBar title={destination?.name ?? 'Destination'} fallback="/destinations" titleFontFamily="Lato-Bold" />
        <ScrollView style={styles.scroll} contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
          {!destination ? (
            <View style={styles.content}>
              <SupportCard style={CARD_STYLE}>
                <SupportHeading eyebrow="DESTINATION" title={loading || !hydrated ? 'Finding your destination...' : 'Destination unavailable'} lato />
                <Text style={styles.copy}>Browse our destinations for more travel inspiration.</Text>
                <SupportButton label="Browse destinations" icon="arrow-forward" variant="dark" lato onPress={() => router.push('/destinations')} />
              </SupportCard>
            </View>
          ) : (
            <>
              <View style={styles.heroWrap}>
                <View style={styles.hero}>
                  <Image
                    accessibilityLabel={`${destination.name} destination photo ${activeHeroImage + 1}`}
                    source={heroImages[activeHeroImage % heroImages.length]}
                    resizeMode="cover"
                    style={styles.heroImage}
                  />
                </View>
                {heroImages.length > 1 ? (
                  <View style={styles.heroDots}>
                    {heroImages.map((_, index) => (
                      <View key={index} style={[styles.heroDot, index === activeHeroImage && styles.heroDotActive]} />
                    ))}
                  </View>
                ) : null}
              </View>
              <View style={styles.content}>
                <SupportCard style={CARD_STYLE}>
                  <SupportHeading eyebrow="PLAN YOUR TRIP" title={`Make your way to ${destination.name}`} lato />
                  <Text style={styles.copy}>Explore available travel services, curated holidays, and visa guidance for your next escape.</Text>
                  {travelServices.filter((item) => ['Flights', 'Hotels', 'Visa'].includes(item.shortTitle)).map((item, index, list) => (
                    <SupportItem
                      key={item.title}
                      tone="plain"
                      title={item.title}
                      icon={item.icon}
                      last={index === list.length - 1}
                      onPress={() => router.push(item.route)}
                    />
                  ))}
                </SupportCard>
                <SupportCard style={CARD_STYLE}>
                  <SupportHeading eyebrow="CURATED FOR YOU" title="Handpicked journeys" lato />
                  {matching.length ? matching.map((item, index) => (
                    <SupportItem
                      key={item.id}
                      tone="plain"
                      title={item.title}
                      detail={`${item.duration} · ${item.price}`}
                      icon="sunny-outline"
                      last={index === matching.length - 1}
                      onPress={() => router.push({ pathname: '/packages/[id]', params: { id: item.id } })}
                    />
                  )) : <Text style={styles.copy}>There are no published packages for this destination right now. Explore all holidays or ask us to help plan your trip.</Text>}
                  <View style={styles.actions}>
                    <SupportButton label="Explore holiday packages" icon="arrow-forward" variant="dark" lato onPress={() => router.push('/packages')} />
                    <SupportButton label="Plan with our travel assistant" variant="soft" lato onPress={() => router.push('/assistant')} />
                  </View>
                </SupportCard>
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </AppScreen>
  );
}

export function generateStaticParams() { return destinationIdeas.map(({ id }) => ({ id })); }

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1, backgroundColor: '#FFFFFF' },
  page: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingBottom: 30 },
  heroWrap: { paddingHorizontal: 16, marginTop: 14, marginBottom: 16 },
  hero: { width: '100%', aspectRatio: 1.7, borderRadius: 22, overflow: 'hidden', backgroundColor: '#103D30' },
  heroImage: { width: '100%', height: '100%' },
  heroDots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 10 },
  heroDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.borderStrong },
  heroDotActive: { width: 16, backgroundColor: '#103D30' },
  content: { paddingHorizontal: 16, gap: 12 },
  copy: { color: Colors.textLight, fontFamily: 'Lato-Regular', fontSize: 14, lineHeight: 21 },
  actions: { gap: 10, marginTop: 8 },
});
