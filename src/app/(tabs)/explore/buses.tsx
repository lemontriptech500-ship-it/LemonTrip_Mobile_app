import { useAppLanguage } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { TextSize, FontWeight } from '@/constants/typography';
import { Text } from '@/components/ui/Text';
import { AppScreen } from '@/components/AppScreen';
import { ServiceTopBar } from '@/components/ui/ServiceHeader';
import type { SortChoice } from '@/components/ui/SortBox';
import { BusCard } from '@/components/buses/BusCards';
import { CityPicker } from '@/components/buses/CityPicker';
import { BUS_ROUTES, BusCardBox as Card, BusHeading as SectionTitle, Chip, EmptyState, Notice, PrimaryButton, goTo } from '@/components/buses/BusUi';
import { Colors } from '@/constants/colors';
import { DateField } from '@/components/DatePickerField';
import { Ui } from '@/constants/theme';
import { POPULAR_ROUTES, getCity, isRealDate, lowestFare, resolveCity, searchBuses, timeOfDay, upcomingDates, formatShortDate, type DeckId } from '@/data/buses';
import { parseSavedQuery, recordRecentSearch } from '@/utils/personalStore';
import { selectBus, setBusSearch, useBusBooking } from '@/utils/busBookingStore';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

const FontFamily = { sans: 'Lato-Regular' } as const;

type Sort = 'earliest' | 'fastest' | 'cheapest' | 'rated';
type Slot = 'any' | 'morning' | 'afternoon' | 'evening' | 'night';
type Kind = 'all' | 'ac' | 'nonac' | 'sleeper' | 'seater';
const SLOTS: { id: Slot; label: string }[] = [
  { id: 'any', label: 'All' }, { id: 'morning', label: 'Morning' }, { id: 'afternoon', label: 'Afternoon' }, { id: 'evening', label: 'Evening' }, { id: 'night', label: 'Night' },
];
const KINDS: { id: Kind; label: string }[] = [
  { id: 'all', label: 'All buses' }, { id: 'ac', label: 'AC' }, { id: 'nonac', label: 'Non-AC' }, { id: 'sleeper', label: 'Sleeper' }, { id: 'seater', label: 'Seater' },
];

const SORTS: SortChoice<Sort>[] = [
  { id: 'earliest', label: 'Earliest', icon: 'time-outline' },
  { id: 'fastest', label: 'Fastest', icon: 'flash-outline' },
  { id: 'cheapest', label: 'Cheapest', icon: 'wallet-outline' },
  { id: 'rated', label: 'Top rated', icon: 'star-outline' },
];

export default function BusesScreen() {
  useAppLanguage();
  const { query } = useLocalSearchParams<{ query?: string }>();
  const { search } = useBusBooking();
  const [picker, setPicker] = useState<'from' | 'to' | null>(null);
  const [searched, setSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sort, setSort] = useState<Sort>('earliest');
  const [slot, setSlot] = useState<Slot>('any');
  const [kind, setKind] = useState<Kind>('all');

  // Restore a saved/recent search (e.g. from Home → Recent searches or the Home search widget).
  useEffect(() => {
    const saved = parseSavedQuery(query);
    const from = typeof saved.from === 'string' ? resolveCity(saved.from)?.code : undefined;
    const to = typeof saved.to === 'string' ? resolveCity(saved.to)?.code : undefined;
    const rawDate = typeof saved.travelDate === 'string' ? saved.travelDate.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3') : '';
    const date = isRealDate(rawDate) && rawDate >= upcomingDates(1)[0] ? rawDate : undefined;
    if (from || to || date) { setBusSearch({ ...(from ? { from } : {}), ...(to ? { to } : {}), ...(date ? { date } : {}) }); if (from && to && from !== to) setSearched(true); }
  }, [query]);

  const results = useMemo(() => {
    if (!searched) return [];
    let list = searchBuses({ from: search.from, to: search.to, date: search.date });
    if (kind === 'ac') list = list.filter((b) => b.ac);
    if (kind === 'nonac') list = list.filter((b) => !b.ac);
    if (kind === 'sleeper') list = list.filter((b) => b.sleeper);
    if (kind === 'seater') list = list.filter((b) => !b.sleeper);
    if (slot !== 'any') list = list.filter((b) => timeOfDay(b.departure) === slot);
    return [...list].sort((a, b) => sort === 'fastest' ? a.durationMin - b.durationMin : sort === 'cheapest' ? lowestFare(a, search.date) - lowestFare(b, search.date) : sort === 'rated' ? b.rating - a.rating : a.departure.localeCompare(b.departure));
  }, [search, searched, slot, sort, kind]);

  const swap = () => setBusSearch({ from: search.to, to: search.from });
  const runSearch = () => {
    if (!search.from || !search.to) { setSearched(false); setErrorMsg('Choose both a departure and an arrival city.'); return; }
    if (search.from === search.to) { setErrorMsg('Departure and arrival cities must be different.'); return; }
    setErrorMsg('');
    setSearched(true);
    void recordRecentSearch('Buses', `${getCity(search.from)?.name} → ${getCity(search.to)?.name}`, JSON.stringify({ from: getCity(search.from)?.name, to: getCity(search.to)?.name, travelDate: search.date }));
  };
  const open = (index: number, deck?: DeckId) => {
    const b = results[index];
    selectBus({ busId: b.id, fromCode: b.fromCode, toCode: b.toCode, date: search.date });
    goTo(BUS_ROUTES.details, { id: b.id, ...(deck ? { deck } : {}) });
  };
  const clearFilters = () => { setSlot('any'); setKind('all'); };

  return (
    <AppScreen headerTone="light" edges={['top']} lato>
      <ServiceTopBar title="Buses" titleFontFamily="Lato-Bold" compact />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flex: 1, backgroundColor: Colors.white }} contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={s.content}>
          <Card style={{ marginTop: 10 }}>
            <View style={s.stations}>
              <CityButton label="From" code={search.from} placeholder="Where from?" icon="radio-button-on-outline" onPress={() => setPicker('from')} />
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Swap cities" onPress={swap} style={s.swap}><Ionicons name="swap-horizontal" size={19} color={Colors.primary} /></TouchableOpacity>
              <CityButton label="To" code={search.to} placeholder="Where to?" icon="location-outline" onPress={() => setPicker('to')} />
            </View>

            <View style={s.detailsRow}>
              <DateField tile label="Departure" value={search.date} placeholder="Add date" onChange={(d) => setBusSearch({ date: d })} />
            </View>

            <Text style={s.label}>Bus type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
              {KINDS.map((k) => <Chip key={k.id} label={k.label} selected={kind === k.id} onPress={() => setKind(k.id)} />)}
            </ScrollView>

            {errorMsg ? <Text style={s.error}>{errorMsg}</Text> : null}
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Search buses" onPress={runSearch} style={s.searchButton}>
              <Ionicons name="search-outline" size={21} color={Colors.white} />
              <Text style={s.searchButtonText}>Search Buses</Text>
              <View style={s.searchArrow}><Ionicons name="arrow-forward" size={21} color={Colors.primaryDark} /></View>
            </TouchableOpacity>
          </Card>

          {searched ? (
            <View style={s.pad}>
              <View style={s.resultHead}>
                <Text style={s.eyebrow} numberOfLines={1}>{`${getCity(search.from)?.code} \u2192 ${getCity(search.to)?.code}  \u00B7  ${formatShortDate(search.date)}`}</Text>
                <View style={s.headRow}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={s.count}>Available buses</Text>
                    <Text style={s.found}>{results.length} {results.length === 1 ? 'bus' : 'buses'} found</Text>
                  </View>
                </View>
              </View>
              <View style={s.toolbar}>
                <View style={s.toolRow}>
                  <View style={s.toolLabel}><Ionicons name="swap-vertical" size={14} color={Colors.primary} /><Text style={s.toolLabelText}>Sort</Text></View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.toolScroll} contentContainerStyle={s.toolChips}>
                    {SORTS.map((o) => <TouchableOpacity key={o.id} accessibilityRole="button" accessibilityState={{ selected: sort === o.id }} onPress={() => setSort(o.id)} style={[s.toolChip, sort === o.id && s.toolChipOn]}><Text style={[s.toolChipText, sort === o.id && s.toolChipTextOn]}>{o.label}</Text></TouchableOpacity>)}
                  </ScrollView>
                </View>
                <View style={s.toolDivider} />
                <View style={s.toolRow}>
                  <View style={s.toolLabel}><Ionicons name="time-outline" size={14} color={Colors.primary} /><Text style={s.toolLabelText}>Time</Text></View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.toolScroll} contentContainerStyle={s.toolChips}>
                    {SLOTS.map((o) => <TouchableOpacity key={o.id} accessibilityRole="button" accessibilityState={{ selected: slot === o.id }} onPress={() => setSlot(o.id)} style={[s.toolChip, slot === o.id && s.toolChipOn]}><Text style={[s.toolChipText, slot === o.id && s.toolChipTextOn]}>{o.label}</Text></TouchableOpacity>)}
                  </ScrollView>
                </View>
              </View>
              {results.length ? results.map((b, i) => (
                <BusCard key={b.id} bus={b} date={search.date} onOpen={() => open(i)} onSelectDeck={(deck) => open(i, deck)} />
              )) : (
                <EmptyState icon="bus-outline" title="No buses match" text="No buses run on this route for the selected date, type or time. Try another date or clear the filters." action={<PrimaryButton variant="soft" label="Clear filters" onPress={clearFilters} />} />
              )}
            </View>
          ) : null}

          {!searched ? (
            <Card>
              <SectionTitle eyebrow="QUICK PICKS" title="Popular routes" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.popular}>
                {POPULAR_ROUTES.map((r) => (
                  <TouchableOpacity key={`${r.from}-${r.to}`} accessibilityRole="button" onPress={() => { setBusSearch({ from: r.from, to: r.to }); setSearched(true); setErrorMsg(''); }} style={s.route}>
                    <Text style={s.routeText}>{getCity(r.from)?.name}</Text><Ionicons name="arrow-forward" size={13} color={Colors.primary} /><Text style={s.routeText}>{getCity(r.to)?.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </Card>
          ) : null}

          <Notice icon="shield-checkmark-outline" title="Demo inventory">Schedules, fares and seat availability shown here are sample data for demonstration. No real bus ticket is issued.</Notice>
        </View>
      </ScrollView>

      <CityPicker visible={picker !== null} title={picker === 'from' ? 'Departure city' : 'Arrival city'} exclude={picker === 'from' ? search.to : search.from}
        onClose={() => setPicker(null)} onSelect={(code) => { setBusSearch(picker === 'from' ? { from: code } : { to: code }); setPicker(null); setErrorMsg(''); }} />
    </AppScreen>
  );
}

function CityButton({ label, code, placeholder, icon, onPress }: { label: string; code: string; placeholder: string; icon: React.ComponentProps<typeof Ionicons>['name']; onPress: () => void }) {
  const city = code ? getCity(code) : undefined;
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${label} city: ${city ? city.name : 'not selected'}`} onPress={onPress} style={s.station}>
      <Ionicons name={icon} size={18} color={Colors.primary} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={s.stationLabel}>{label}</Text>
        <Text style={[s.stationValue, !city && { color: Colors.textLight, fontWeight: FontWeight.semibold }]} numberOfLines={1}>{city ? city.name : placeholder}</Text>
        {city ? <Text style={s.stationCode}>{city.code} · {city.state}</Text> : null}
      </View>
      <Ionicons name="chevron-down" size={16} color={Colors.textLight} />
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  content: { width: '100%', maxWidth: 760, alignSelf: 'center' },
  pad: { paddingHorizontal: 10 },
  stations: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailsRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  station: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 62, paddingHorizontal: 9, paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  stationLabel: { ...Ui.eyebrow, fontFamily: 'Lato-Black', color: Colors.textLight, letterSpacing: 0.4, textTransform: 'none' },
  stationValue: { fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, fontWeight: FontWeight.extraBold, color: Colors.textDark, marginTop: 2 },
  stationCode: { fontFamily: FontFamily.sans, fontSize: TextSize.micro, color: Colors.textLight, marginTop: 1 },
  swap: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  label: { ...Ui.eyebrow, fontFamily: 'Lato-Black', color: Colors.textLight, marginTop: 16, marginBottom: 8 },
  chips: { gap: 8, alignItems: 'center' },
  toolbar: { marginBottom: 14, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 18, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  toolRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  toolLabel: { width: 52, flexDirection: 'row', alignItems: 'center', gap: 4 },
  toolLabelText: { fontFamily: 'Lato-Black', fontSize: TextSize.caption, color: Colors.textDark },
  toolScroll: { flex: 1 },
  toolDivider: { height: 1, backgroundColor: Colors.border },
  toolChips: { gap: 6, alignItems: 'center', paddingRight: 4 },
  toolChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  toolChipOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  toolChipText: { fontFamily: 'Lato-Bold', fontSize: TextSize.caption, color: Colors.textDark },
  toolChipTextOn: { color: Colors.white },
  error: { fontFamily: FontFamily.sans, fontSize: TextSize.caption, color: Colors.error, marginTop: 10 },
  searchButton: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, paddingLeft: 20, paddingRight: 8, borderRadius: 30, backgroundColor: Colors.primary },
  searchButtonText: { flex: 1, color: Colors.white, fontFamily: 'Lato-Bold', fontSize: TextSize.bodyLarge, textAlign: 'center' },
  searchArrow: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 21, backgroundColor: Colors.white },
  popular: { flexDirection: 'row', gap: 8, paddingRight: Ui.space.page },
  route: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 999, backgroundColor: Colors.surfaceMuted },
  routeText: { fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.extraBold, color: Colors.primary },
  resultHead: { marginBottom: 12, marginTop: 4 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  found: { fontFamily: 'Lato-Regular', fontSize: TextSize.caption, color: Colors.textLight, marginTop: 2 },
  eyebrow: { ...Ui.eyebrow, fontFamily: 'Lato-Black', color: Colors.secondary },
  count: { fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, fontWeight: FontWeight.extraBold, color: Colors.textDark, marginTop: 3 },
});