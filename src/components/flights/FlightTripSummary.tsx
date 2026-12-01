import { useAppLanguage } from '@/utils/intl';
import { getAppLocale } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { TextSize, FontWeight } from '@/constants/typography';
import { Text } from '@/components/ui/Text';
import { Ui } from '@/constants/theme';
import { Colors } from '@/constants/colors';

import { StyleSheet, View } from 'react-native';
import type { FlightFareOption } from './types';

const FontFamily = { sans: 'Lato-Regular' } as const;

type FlightTripSummaryProps = {
  fareOption: FlightFareOption | null;
  onContinue: () => void;
};

function formatPrice(amount: number | undefined, currency: string) {
  if (amount === undefined) return 'Not provided';
  try {
    return new Intl.NumberFormat(getAppLocale(), { style: 'currency', currency }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString(getAppLocale())}`;
  }
}

export default function FlightTripSummary({ fareOption, onContinue }: FlightTripSummaryProps) {
  useAppLanguage();
  const currency = fareOption?.price.currency ?? '';
  const rows: Array<{ label: string; amount: number | undefined; total?: boolean }> = [
    { label: 'Base fare', amount: fareOption?.price.baseFare },
    { label: 'Taxes', amount: fareOption?.price.taxes },
    { label: 'Fees', amount: fareOption?.price.fees },
    { label: 'Total', amount: fareOption?.price.total, total: true },
  ];

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Trip summary</Text>
      <Text style={styles.subtitle}>{fareOption ? fareOption.name : 'Select an available fare'}</Text>
      {rows.map((row) => (
        <View key={row.label} style={[styles.row, row.total && styles.totalRow]}>
          <Text style={[styles.label, row.total && styles.totalLabel]}>{row.label}</Text>
          <Text style={[styles.amount, row.total && styles.totalAmount]}>{formatPrice(row.amount, currency)}</Text>
        </View>
      ))}
      <Text style={styles.disclaimer}>Breakdown is shown as returned by the flight service.</Text>
      <TouchableOpacity accessibilityRole="button" disabled={!fareOption} onPress={onContinue} style={[styles.continueButton, !fareOption && styles.continueDisabled]}>
        <Text style={styles.continueText}>Continue</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...Ui.card, padding: Ui.space.card, borderWidth: 1, borderColor: Colors.border, borderRadius: Ui.radius.card, backgroundColor: Colors.surface },
  title: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.bodyLarge, fontWeight: FontWeight.extraBold },
  subtitle: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.caption, marginTop: 4, marginBottom: 9 },
  row: { minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  totalRow: { minHeight: 48, marginTop: 5, borderTopWidth: 1, borderTopColor: Colors.border },
  label: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.micro },
  amount: { color: Colors.textDark, fontFamily: FontFamily.sans, fontSize: TextSize.title, fontWeight: FontWeight.bold },
  totalLabel: { color: Colors.textDark, fontFamily: 'Lato-Black', fontSize: TextSize.caption },
  totalAmount: { color: Colors.primaryDark, fontFamily: 'Lato-Black', fontSize: TextSize.bodyLarge },
  disclaimer: { color: Colors.textLight, fontFamily: FontFamily.sans, fontSize: TextSize.body, lineHeight: 19, marginTop: 1 },
  continueButton: { minHeight: Ui.button.minHeight, alignItems: 'center', justifyContent: 'center', marginTop: 14, borderRadius: Ui.radius.button, backgroundColor: '#103D30' },
  continueDisabled: { opacity: 0.5 },
  continueText: { color: Colors.white, fontFamily: FontFamily.sans, fontSize: TextSize.body, fontWeight: FontWeight.extraBold },
});