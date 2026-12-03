import type { ImageSourcePropType } from 'react-native';

/** Cover image shown under the title of each service search screen. */
export const SERVICE_COVERS = {
  flights: require('../../assets/images/herolatestnew.png'),
  hotels: require('../../assets/images/Modern Plaza with Mosque and Pavilion.png'),
  buses: require('../../assets/images/Modern Coach Bus by a Grand Mosque.png'),
  // File name is cut off in Explorer ("Daylight High-Speed Train and Mosque Sk…") - confirm the exact name.
  trains: require('../../assets/images/Daylight High-Speed Train and Mosque Skyline.png'),
  visa: require('../../assets/images/Passport to Paris Riverside.png'),
} satisfies Record<string, ImageSourcePropType>;
