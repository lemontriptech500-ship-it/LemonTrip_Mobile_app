import { useAppLanguage } from '@/utils/intl';
import { TouchableOpacity } from '@/components/ui/Pressable';
import { TextSize } from '@/constants/typography';
import { Text } from '@/components/ui/Text';
import { Colors } from '@/constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { removeFromCart, useCart } from '@/utils/cartStore';
import { router } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { InfoBanner } from '@/components/account/InfoBanner';
import { AppScreen as SafeAreaView } from '@/components/AppScreen';

const LATO = { regular: 'Lato-Regular', semibold: 'Lato-Bold', bold: 'Lato-Bold', extrabold: 'Lato-Black' } as const;
const GREEN = '#103D30';

export default function CartScreen() {
  useAppLanguage();
  const cart = useCart();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/home');
    }
  };

  const handleCheckout = () => router.push('/checkout');

  const banner = <InfoBanner neutral lato title="Your trip cart" text="Review everything before checkout." />;

  return (
    <SafeAreaView headerTone="light" style={styles.safeArea} edges={['top']} lato>
      <View style={styles.screen}>
      <View style={styles.topBar}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={handleBack} style={styles.topBtn}>
          <Ionicons name="arrow-back" size={22} color="#000000" />
        </TouchableOpacity>
        <Text accessibilityRole="header" style={styles.topTitle}>Your trip cart</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings' as never)} style={styles.topBtn}>
          <Ionicons name="settings-outline" size={20} color="#000000" />
        </TouchableOpacity>
      </View>

      {cart.length === 0 ? (
        <View style={styles.flex}>
          {banner}
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}><Ionicons name="bag-handle-outline" size={36} color="#000000" /></View>
            <Text style={styles.emptyTitle}>Your cart is empty</Text>
            <Text style={styles.emptySubtitle}>
              Browse flights, hotels, and packages to add items to your cart.
            </Text>
            <TouchableOpacity accessibilityRole="button" style={styles.browseButton} onPress={() => router.push('/(tabs)/explore')}>
              <Text style={styles.browseButtonText}>Browse Services</Text>
              <Ionicons name="arrow-forward" size={18} color={Colors.white} />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <>
          <FlatList
            data={cart}
            keyExtractor={(item) => item.id}
            ListHeaderComponent={banner}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <View style={styles.card}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.serviceTag}>{item.serviceName}</Text>
                  <Text style={styles.itemName}>{item.itemName}</Text>
                  <Text style={styles.price}>{item.price}</Text>
                </View>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Remove from cart" onPress={() => removeFromCart(item.id)}>
                  <Ionicons name="trash-outline" size={20} color={Colors.error} />
                </TouchableOpacity>
              </View>
            )}
          />
          <View style={styles.footer}>
            <TouchableOpacity accessibilityRole="button" style={styles.checkoutButton} onPress={handleCheckout}>
              <Text style={styles.checkoutButtonText}>Proceed to Checkout ({cart.length})</Text>
              <Ionicons name="arrow-forward" size={20} color={Colors.white} />
            </TouchableOpacity>
          </View>
        </>
      )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.white },
  screen: { flex: 1, backgroundColor: Colors.white },
  flex: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: Colors.surface },
  topBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  topTitle: { flex: 1, fontFamily: LATO.bold, fontSize: TextSize.title, color: '#000000' },
  emptyState: { flex: 1, justifyContent: 'flex-start', alignItems: 'center', paddingHorizontal: 32, paddingTop: 40 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.borderStrong, marginBottom: 16 },
  emptyTitle: { fontFamily: LATO.extrabold, fontSize: 20, color: Colors.textDark, marginBottom: 8, textAlign: 'center' },
  emptySubtitle: { fontFamily: LATO.regular, fontSize: 14, color: Colors.textLight, textAlign: 'center', lineHeight: 21, marginBottom: 20 },
  browseButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 24, borderRadius: 24, backgroundColor: GREEN },
  browseButtonText: { color: Colors.white, fontFamily: LATO.bold, fontSize: 15 },
  list: { paddingHorizontal: 0, paddingBottom: 20, gap: 10 },
  card: { marginHorizontal: 16, paddingHorizontal: 18, paddingVertical: 15, flexDirection: 'row', alignItems: 'center', borderRadius: 18, borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: Colors.white },
  serviceTag: { fontFamily: LATO.extrabold, fontSize: TextSize.micro, letterSpacing: 0.8, color: Colors.textLight, marginBottom: 4 },
  itemName: { fontFamily: LATO.bold, fontSize: TextSize.bodyLarge, color: Colors.textDark, marginBottom: 4 },
  price: { fontFamily: LATO.extrabold, fontSize: TextSize.title, color: GREEN },
  footer: { padding: 16, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.white },
  checkoutButton: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 27, backgroundColor: GREEN },
  checkoutButtonText: { color: Colors.white, fontFamily: LATO.bold, fontSize: TextSize.bodyLarge },
});