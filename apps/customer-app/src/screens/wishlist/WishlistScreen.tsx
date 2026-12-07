import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SmartImage } from '../../components/SmartImage';
import { Colors } from '../../constants/colors';
import { useAddToCartMutation } from '../../api/cartApi';
import { useGetWishlistQuery, useRemoveFromWishlistMutation } from '../../api/wishlistApi';
import { isWishlistItemAvailable, type WishlistItem } from '../../utils/wishlist';
import { addItem } from '../../store/slices/cartSlice';
import { showToast } from '../../store/slices/uiSlice';
import { useDispatch } from 'react-redux';

export default function WishlistScreen({ navigation }: any) {
  const dispatch = useDispatch();
  const { data, isLoading, isFetching, isError, refetch } = useGetWishlistQuery();
  const [removeFromWishlist, removeState] = useRemoveFromWishlistMutation();
  const [addToCart, cartState] = useAddToCartMutation();
  const [activeProductId, setActiveProductId] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    void refetch();
  }, [refetch]));

  const handleRemove = async (item: WishlistItem) => {
    setActiveProductId(item.productId);
    try {
      await removeFromWishlist(item.productId).unwrap();
    } catch (error: any) {
      Alert.alert('Could not remove item', error?.data?.message || 'Please try again.');
    } finally {
      setActiveProductId(null);
    }
  };

  const handleAddToCart = async (item: WishlistItem) => {
    const product = item.product;
    if (!product || !isWishlistItemAvailable(item)) {
      Alert.alert('Unavailable', 'This product is not currently available.');
      return;
    }
    setActiveProductId(item.productId);
    try {
      await addToCart({ productId: item.productId, quantity: 1 }).unwrap();
      dispatch(addItem({
        productId: item.productId,
        name: product.name,
        price: product.price,
        quantity: 1,
        image: product.image || undefined,
      }));
      dispatch(showToast(`${product.name} added to cart`));
    } catch (error: any) {
      Alert.alert('Could not add to cart', error?.data?.message || 'Please try again.');
    } finally {
      setActiveProductId(null);
    }
  };

  const renderItem = ({ item }: { item: WishlistItem }) => {
    const product = item.product;
    const isAvailable = isWishlistItemAvailable(item);
    const busy = activeProductId === item.productId;
    return (
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.productArea}
          disabled={!product}
          onPress={() => product && navigation.navigate('ProductDetail', { productId: item.productId })}
          accessibilityRole="button"
          accessibilityLabel={product ? `View ${product.name}` : 'Unavailable product'}
        >
          {product?.image ? <SmartImage uri={product.image} style={styles.image} /> : (
            <View style={[styles.image, styles.imagePlaceholder]}><Ionicons name="image-outline" size={30} color="#999" /></View>
          )}
          <View style={styles.details}>
            <Text style={styles.name} numberOfLines={2}>{product?.name || 'Product unavailable'}</Text>
            {product && <Text style={styles.price}>₹{Number(product.price || 0).toLocaleString('en-IN')}</Text>}
            <Text style={[styles.availability, isAvailable ? styles.available : styles.unavailable]}>
              {isAvailable ? 'Available' : 'Currently unavailable'}
            </Text>
          </View>
        </TouchableOpacity>
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.cartButton, (!product || !isWishlistItemAvailable(item) || busy || cartState.isLoading) && styles.disabled]}
            onPress={() => void handleAddToCart(item)}
            disabled={!product || !isWishlistItemAvailable(item) || busy || cartState.isLoading}
            accessibilityState={{ disabled: !product || !isAvailable || busy || cartState.isLoading }}
            accessibilityRole="button"
            accessibilityLabel={`Add ${product?.name || 'product'} to cart`}
          >
            {busy && cartState.isLoading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.cartText}>Add to Cart</Text>}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.removeButton}
            onPress={() => void handleRemove(item)}
            disabled={busy || removeState.isLoading}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${product?.name || 'product'} from wishlist`}
          >
            {busy && removeState.isLoading ? <ActivityIndicator color={Colors.primary} size="small" /> : <Ionicons name="heart" size={22} color={Colors.primary} />}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title="Wishlist" showBackButton />
      {isLoading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /></View>
      ) : isError ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={44} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>Could not load wishlist</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => void refetch()}><Text style={styles.retryText}>Retry</Text></TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={data?.items || []}
          keyExtractor={(item) => item.productId}
          renderItem={renderItem}
          contentContainerStyle={data?.items.length ? styles.list : styles.emptyList}
          refreshControl={<RefreshControl refreshing={isFetching} onRefresh={() => void refetch()} colors={[Colors.primary]} />}
          ListEmptyComponent={(
            <View style={styles.center}>
              <Ionicons name="heart-outline" size={54} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>Your wishlist is empty</Text>
              <Text style={styles.emptyText}>Save products to find them here later.</Text>
              <TouchableOpacity style={styles.retryButton} onPress={() => navigation.navigate('Main', { screen: 'Home' })}>
                <Text style={styles.retryText}>Browse products</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  list: { padding: 16, paddingBottom: 32 },
  emptyList: { flexGrow: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 12, elevation: 1 },
  productArea: { flexDirection: 'row' },
  image: { width: 84, height: 84, borderRadius: 8, backgroundColor: '#f4f4f4' },
  imagePlaceholder: { alignItems: 'center', justifyContent: 'center' },
  details: { flex: 1, marginLeft: 12, justifyContent: 'center' },
  name: { color: Colors.textPrimary, fontSize: 15, fontWeight: '600' },
  price: { color: Colors.textPrimary, fontSize: 16, fontWeight: '700', marginTop: 6 },
  availability: { fontSize: 12, marginTop: 4 },
  available: { color: '#16833d' },
  unavailable: { color: Colors.textMuted },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginTop: 12 },
  cartButton: { backgroundColor: Colors.primary, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 8, minWidth: 112, alignItems: 'center' },
  disabled: { opacity: 0.5 },
  cartText: { color: '#fff', fontWeight: '700' },
  removeButton: { width: 44, height: 40, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  emptyTitle: { color: Colors.textPrimary, fontSize: 18, fontWeight: '700', marginTop: 14 },
  emptyText: { color: Colors.textMuted, fontSize: 14, textAlign: 'center', marginTop: 6 },
  retryButton: { backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 18, paddingVertical: 11, marginTop: 16 },
  retryText: { color: '#fff', fontWeight: '700' },
});
