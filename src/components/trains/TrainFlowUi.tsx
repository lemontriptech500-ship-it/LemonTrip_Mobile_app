/**
 * Train booking-flow UI kit. The six steps (select → passengers → seats → review → payment → done)
 * share the same light layout as the flight and bus flows: back/settings header, banner, round step
 * tracker, white cards and a sticky pill-button footer. The pieces below are thin aliases so the three
 * flows stay visually identical.
 */
import { BRAND, INTER, FlightGallery, FlightHeading, FlightProgressBar, FlightShell, FlightTag } from '@/components/flights/FlightFlowUi';
import { BusCardBox, BusFooter, BusInput, BusNotice, BusRow } from '@/components/buses/BusUi';
import type { ReactNode } from 'react';
import type { ImageSourcePropType } from 'react-native';

export {
  Chip, EmptyState, Pill, PrimaryButton, TRAIN_ROUTES, goBackOr, goTo, replaceTo,
} from '@/components/trains/TrainUi';
export { BRAND, INTER };
export {
  FlightHeading as TrainHeading, FlightTag as TrainTag,
  BusCardBox as TrainCardBox, BusFooter as TrainFooter, BusInput as TrainInput, BusNotice as TrainNotice, BusRow as TrainRow,
};

export const TRAIN_DONE_BANNER: ImageSourcePropType = require('../../../assets/images/Celebratory Green Payment Confirmation Banner.png');

export const TRAIN_STEPS = ['Select', 'Passengers', 'Seats', 'Review', 'Payment', 'Done'] as const;

export function TrainShell({ children, footer, onBack }: { children: ReactNode; footer?: ReactNode; onBack: () => void }) {
  return <FlightShell title="Trains" onBack={onBack} footer={footer}>{children}</FlightShell>;
}
/** Auto-sliding train photos (exterior, coach interior, seats). Used on the first train step only. Swap the ids/labels for your own photos any time. */
const trainPhoto = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=85`;
export const TRAIN_GALLERY = [
  { label: 'Exterior', uri: trainPhoto('photo-1474487548417-781cb71495f3') },
  { label: 'Coach interior', uri: trainPhoto('photo-1527684651001-731c474bbb5a') },
  { label: 'Seats & berths', uri: trainPhoto('photo-1515165562839-978bbcf9e000') },
  { label: 'At the station', uri: trainPhoto('photo-1532105956626-9569c03602f6') },
  { label: 'Scenic route', uri: trainPhoto('photo-1535535112387-56ffe8db21ff') },
];
export function TrainGallery() {
  return <FlightGallery images={TRAIN_GALLERY} fallbackIcon="train" />;
}
export function TrainSteps({ current }: { current: 0 | 1 | 2 | 3 | 4 | 5 }) {
  return <FlightProgressBar steps={TRAIN_STEPS} current={current} />;
}
/** @deprecated The photo banner was removed. Kept as a no-op so any screen still importing it keeps working. */
export function TrainBanner(_props: { title?: string; text?: string }) {
  return null;
}