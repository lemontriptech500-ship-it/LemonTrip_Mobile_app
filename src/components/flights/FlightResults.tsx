import { useAppLanguage } from '@/utils/intl';
import { Text } from '@/components/ui/Text';
import { EmptyState, PrimaryButton } from '@/components/trains/TrainUi';
import { Colors } from '@/constants/colors';
import { TextSize } from '@/constants/typography';
import { Ui } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import FlightCard from './FlightCard';
import FlightFilters, { periodFor } from './FlightFilters';
import { FlightSortOptions } from './FlightSort';
import { emptyFlightFilters, type FlightFiltersState, type FlightOffer, type FlightSortOption } from './types';

type FlightResultsProps = { offers: FlightOffer[]; loading: boolean; onSelect: (offer: FlightOffer) => void; dateLabel?: string; routeLabel?: string };

export default function FlightResults({ offers, loading, onSelect, dateLabel, routeLabel }: FlightResultsProps) {
  useAppLanguage();
  const [filters, setFilters] = useState<FlightFiltersState>(emptyFlightFilters);
  const [sort, setSort] = useState<FlightSortOption>('recommended');

  const visibleOffers = useMemo(() => {
    const filtered = offers.filter((offer) => {
      const stopType = offer.stops === 0 ? 'Nonstop' : offer.stops === 1 ? '1 stop' : '2+ stops';
      const baggageIncluded = Boolean(offer.baggage && /included|\d+\s?(kg|pc|piece)/i.test(offer.baggage));
      return (!filters.stops.length || filters.stops.includes(stopType))
        && (!filters.airlines.length || filters.airlines.includes(offer.airline.name))
        && (!filters.departurePeriods.length || filters.departurePeriods.includes(periodFor(offer.departure.time)))
        && (!filters.arrivalPeriods.length || filters.arrivalPeriods.includes(periodFor(offer.arrival.time)))
        && (filters.maxDurationHours === null || offer.durationMinutes <= filters.maxDurationHours * 60)
        && (filters.maxPrice === null || offer.price.amount <= filters.maxPrice)
        && (filters.baggage === 'any' || (filters.baggage === 'included' ? baggageIncluded : !baggageIncluded));
    });
    if (sort === 'cheapest') filtered.sort((a, b) => a.price.amount - b.price.amount);
    if (sort === 'fastest') filtered.sort((a, b) => a.durationMinutes - b.durationMinutes);
    if (sort === 'earliest') filtered.sort((a, b) => new Date(a.departure.time).getTime() - new Date(b.departure.time).getTime());
    return filtered;
  }, [offers, filters, sort]);

  const bestId = visibleOffers.length > 1 ? visibleOffers.reduce((a, b) => (b.price.amount < a.price.amount ? b : a)).id : null;
  const ready = !loading && offers.length > 0;

  const header = (
    <View style={s.head}>
      {routeLabel ? <Text style={s.route} numberOfLines={1}>{routeLabel}</Text> : null}
      <View style={s.headRow}>
        <View style={s.headLeft}>
          <Text style={s.title}>{loading ? 'Searching available flights' : 'Available flights'}</Text>
          {ready ? <Text style={s.count}>{visibleOffers.length} {visibleOffers.length === 1 ? 'flight' : 'flights'} {visibleOffers.length === offers.length ? 'found' : 'match'}</Text> : null}
        </View>
      </View>
    </View>
  );

  if (loading) {
    return <View>{header}{[0, 1, 2].map((i) => <View key={i} style={s.skeleton}><View style={s.skLine} /><View style={s.skRoute} /><View style={s.skLineShort} /></View>)}</View>;
  }
  if (offers.length === 0) {
    return <View>{header}<EmptyState icon="airplane-outline" title="No flights found" text="Try another date or adjust your search details." /></View>;
  }

  return (
    <View>
      {header}
      <View style={s.toolbar}>
        <View style={s.toolRow}>
          <View style={s.toolLabel}><Ionicons name="swap-vertical" size={14} color={Colors.primary} /><Text style={s.toolLabelText}>Sort</Text></View>
          <FlightSortOptions selected={sort} onChange={setSort} />
        </View>
        <View style={s.toolDivider} />
        <FlightFilters offers={offers} value={filters} onChange={setFilters} />
      </View>
      {visibleOffers.length ? visibleOffers.map((offer) => <FlightCard key={offer.id} offer={offer} onSelect={onSelect} best={offer.id === bestId} dateLabel={dateLabel} />) : (
        <EmptyState icon="airplane-outline" title="No flights match these filters" text="Clear a filter to see more available flights." action={<PrimaryButton variant="soft" label="Clear filters" onPress={() => setFilters(emptyFlightFilters)} />} />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  head: { marginTop: 4, marginBottom: 10 },
  route: { fontFamily: 'Lato-Regular', fontSize: 13, color: '#1B6B4A', marginBottom: 6 },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  headLeft: { flex: 1, minWidth: 0 },
  title: { fontFamily: 'Lato-Black', fontSize: 18, lineHeight: 24, color: Colors.textDark },
  count: { fontFamily: 'Lato-Regular', fontSize: 13, color: Colors.secondary, marginTop: 2 },
  toolbar: { marginBottom: 14, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 18, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  toolRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  toolLabel: { width: 52, flexDirection: 'row', alignItems: 'center', gap: 4 },
  toolLabelText: { fontFamily: 'Lato-Black', fontSize: TextSize.caption, color: Colors.textDark },
  toolDivider: { height: 1, backgroundColor: Colors.border },
  skeleton: { ...Ui.card, minHeight: 150, padding: 14, marginBottom: 12, justifyContent: 'space-between' },
  skLine: { width: '42%', height: 11, backgroundColor: Colors.surfaceMuted, borderRadius: 6 },
  skLineShort: { width: '34%', height: 12, backgroundColor: Colors.surfaceMuted, borderRadius: 6 },
  skRoute: { width: '100%', height: 44, backgroundColor: Colors.surfaceMuted, borderRadius: 9 },
});