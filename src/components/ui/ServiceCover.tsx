import { SERVICE_COVERS } from '@/constants/serviceCovers';
import { Ui } from '@/constants/theme';
import { Colors } from '@/constants/colors';
import { Image, StyleSheet, View } from 'react-native';

/** Rounded cover image placed between a service screen's title and its search card. */
export function ServiceCover({ service }: { service: keyof typeof SERVICE_COVERS }) {
  return (
    <View style={s.wrap} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={SERVICE_COVERS[service]} resizeMode="cover" style={s.img} />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { height: 160, marginHorizontal: 10, marginTop: 10, borderRadius: 22, overflow: 'hidden', backgroundColor: Colors.surfaceMuted },
  img: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
});