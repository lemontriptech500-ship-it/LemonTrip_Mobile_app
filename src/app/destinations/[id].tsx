import { useAppLanguage } from '@/utils/intl';
import { useClientReady } from '@/utils/useClientReady';
import { Text } from '@/components/ui/Text';
import { AppScreen } from '@/components/AppScreen';
import { ServiceBanner, ServiceTopBar } from '@/components/ui/ServiceHeader';
import { SupportButton, SupportCard, SupportHeading, SupportItem } from '@/components/support/SupportKit';
import { destinationIdeas } from '@/data/mock/destinations';
import { travelServices } from '@/constants/navigation';
import { Colors } from '@/constants/colors';
import type { Destination, TravelPackage } from '@/types/content';
import { useContentItems } from '@/utils/contentApi';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

const CARD_STYLE = { marginHorizontal: 0, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.borderStrong };

export default function DestinationScreen() {
  useAppLanguage();
  const { id } = useLocalSearchParams<{ id: string }>();
  const hydrated = useClientReady();
  const { items, loading } = useContentItems<Destination>('destination');
  const { items: packages } = useContentItems<TravelPackage>('package');
  const destination = hydrated ? (items.find((item) => item.id === id) ?? destinationIdeas.find((item) => item.id === id)) : undefined;
  const matching = destination ? packages.filter((item) => `${item.destination ?? ''} ${item.title}`.toLowerCase().includes(destination.name.toLowerCase())) : [];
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
              <ServiceBanner
                eyebrow="DESTINATION"
                title={destination.name}
                subtitle={destination.priceFrom}
                image={{ uri: destination.image }}
                aspectRatio={1.7}
                copyWidth="80%"
                copyPosition="bottomLeft"
                large
                scrim
              />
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
  content: { paddingHorizontal: 16, gap: 12 },
  copy: { color: Colors.textLight, fontFamily: 'Lato-Regular', fontSize: 14, lineHeight: 21 },
  actions: { gap: 10, marginTop: 8 },
});
