import { TextSize, FontFamily } from '@/constants/typography';
import { LatoTextProvider } from '@/components/ui/Text';

import { Brand, Colors } from '@/constants/colors';
import { translate, useAppLanguage } from '@/utils/intl';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StyleSheet, TouchableOpacity, View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const icon = (active: IconName, inactive: IconName) => {
  const TabIcon = ({ focused }: { color: ColorValue; focused: boolean; size: number }) => (
    <View style={styles.iconWrap}>
      <Ionicons
        name={focused ? active : inactive}
        size={22}
        color={focused ? Brand.forest : Colors.textLight}
      />
    </View>
  );

  TabIcon.displayName = `TabIcon(${active})`;
  return TabIcon;
};

export default function TabsLayout() {
  const language = useAppLanguage();
  const insets = useSafeAreaInsets();

  return (
    <LatoTextProvider>
    <Tabs
      initialRouteName="home"
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarLabelPosition: 'below-icon',
        tabBarButton: ({ ref, delayLongPress, disabled, onBlur, onFocus, onLongPress, onPress, onPressIn, onPressOut, ...props }) => (
          <TouchableOpacity
            {...props}
            delayLongPress={delayLongPress ?? undefined}
            disabled={disabled ?? undefined}
            onBlur={onBlur ?? undefined}
            onFocus={onFocus ?? undefined}
            onLongPress={onLongPress ?? undefined}
            onPress={onPress ?? undefined}
            onPressIn={onPressIn ?? undefined}
            onPressOut={onPressOut ?? undefined}
            activeOpacity={1}
          />
        ),
        tabBarActiveTintColor: Brand.forest,
        tabBarInactiveTintColor: Colors.textLight,
        tabBarLabelStyle: [styles.label, language === 'Hindi' && { fontFamily: FontFamily.hindi }],
        tabBarItemStyle: { paddingTop: 6 },
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 0,
          height: 72 + insets.bottom,
          paddingBottom: insets.bottom + 6,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          shadowColor: '#0F3D2E',
          shadowOpacity: 0.1,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: -4 },
          elevation: 12,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: translate('Home'),
          tabBarIcon: icon('home', 'home-outline'),
        }}
      />

      <Tabs.Screen
        name="explore"
        options={{
          title: translate('Explore'),
          tabBarIcon: icon('compass', 'compass-outline'),
        }}
      />

      <Tabs.Screen
        name="bookings"
        options={{
          title: translate('My Trips'),
          tabBarIcon: icon('briefcase', 'briefcase-outline'),
        }}
      />

      <Tabs.Screen
        name="wallet"
        options={{
          title: translate('Wallet'),
          tabBarIcon: icon('wallet', 'wallet-outline'),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: translate('Profile'),
          tabBarIcon: icon('person', 'person-outline'),
        }}
      />

      <Tabs.Screen name="planner" options={{ href: null }} />
      <Tabs.Screen name="deals" options={{ href: null }} />
      <Tabs.Screen name="wishlist" options={{ href: null }} />

      <Tabs.Screen
        name="booking-confirmation"
        options={{
          href: null,
          title: translate('Booking Confirmation'),
        }}
      />
    </Tabs>
    </LatoTextProvider>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: 'Lato-Regular',
    fontSize: TextSize.micro,
    marginTop: 4,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
