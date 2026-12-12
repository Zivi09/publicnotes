import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { Input, Button, EmptyState } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useShoppingStore } from '../stores/shoppingStore';
import { useWishlistStore } from '../stores/wishlistStore';
import { SHOPPING_CATEGORIES } from '../config/constants';
import { LOCAL_GUEST_ID } from '../lib/storage';
import type { ShoppingItem, WishlistItem } from '../types';

export function ShoppingScreen({ navigation }: any) {
  const { colors, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const isDark = theme === 'dark';

  const { user, activeSpaceId } = useAuthStore();
  const { items, fetchItems, addItem, updateItem, deleteItem, subscribe } = useShoppingStore();
  const { items: wishlist, fetchItems: fetchWishlist, subscribe: subscribeWishlist } =
    useWishlistStore();

  const [tab, setTab] = useState<'shopping' | 'wishlist'>('shopping');
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(SHOPPING_CATEGORIES[0]);
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('pcs');
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    fetchItems(activeSpaceId);
    fetchWishlist(activeSpaceId);
  }, [activeSpaceId]);

  useEffect(() => {
    const u1 = subscribe(activeSpaceId);
    const u2 = subscribeWishlist(activeSpaceId);
    return () => {
      u1();
      u2();
    };
  }, [activeSpaceId]);

  const toggleChecked = (id: string, checked: boolean) => updateItem(id, { checked: !checked });

  const remainingItems = items.filter((i) => !i.checked);
  const inCartItems = items.filter((i) => i.checked);

  const saveItem = async () => {
    if (!name.trim()) return;
    try {
      await addItem({
        spaceId: activeSpaceId ?? null,
        name: name.trim(),
        quantity: parseInt(quantity, 10) || 1,
        unit: unit.trim() || 'pcs',
        category,
        authorId: user?.id || LOCAL_GUEST_ID,
      });
      setModalVisible(false);
      setName('');
      setQuantity('1');
    } catch {
      Alert.alert('Error', 'Failed to add item');
    }
  };

  const renderShoppingItem = (item: ShoppingItem) => (
    <Pressable
      key={item.id}
      onPress={() => toggleChecked(item.id, item.checked)}
      onLongPress={() => {
        Alert.alert('Delete item', `Remove "${item.name}"?`, [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: () => deleteItem(item.id) },
        ]);
      }}
      style={[styles.itemCard, { backgroundColor: colors.surface }]}
    >
      <View style={styles.itemRow}>
        <View
          style={[
            styles.circle,
            { borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#D1D5DB' },
          ]}
        >
          {item.checked && (
            <Ionicons name="checkmark-circle" size={26} color="#10B981" style={styles.checkedIcon} />
          )}
        </View>
        <View style={styles.itemContent}>
          <Text
            style={[
              styles.itemName,
              { color: colors.text },
              item.checked && { textDecorationLine: 'line-through', opacity: 0.6 },
            ]}
          >
            {item.name}
          </Text>
          <Text style={[styles.metaText, { color: colors.textSecondary }]}>
            {item.category}
            {item.author?.name ? ` • by ${item.author.name.split(' ')[0]}` : ''}
          </Text>
        </View>
        <View style={[styles.qtyBadge, { backgroundColor: colors.surfaceVariant }]}>
          <Text style={[styles.qtyText, { color: colors.text }]}>
            {item.quantity} {item.unit || 'pcs'}
          </Text>
        </View>
      </View>
    </Pressable>
  );

  const renderWishItem = (item: WishlistItem) => (
    <Pressable
      key={item.id}
      onPress={() => navigation.navigate('WishlistDetail', { item })}
      style={[styles.wishCard, { backgroundColor: colors.surface }]}
    >
      <View style={[styles.wishIconBg, { backgroundColor: isDark ? '#2D293B' : '#FFF1F2' }]}>
        <Ionicons name="gift" size={22} color={isDark ? '#E91E8C' : '#FB7185'} />
      </View>
      <View style={styles.wishContent}>
        <Text style={[styles.wishTitle, { color: colors.text }]} numberOfLines={1}>
          {item.title}
        </Text>
        <View style={styles.wishPriceRow}>
          <Text style={[styles.wishPrice, { color: '#10B981' }]}>
            {item.price !== undefined ? `$${item.price}` : item.category}
          </Text>
          {item.author?.name ? (
            <Text style={[styles.wishBy, { color: colors.textSecondary }]}>
              by {item.author.name.split(' ')[0]}
            </Text>
          ) : null}
        </View>
      </View>
      {item.purchased && (
        <View style={styles.purchasedBadge}>
          <Text style={styles.purchasedText}>Purchased</Text>
        </View>
      )}
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 12, 48) }]}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: colors.surfaceVariant }]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {tab === 'shopping' ? 'Shopping' : 'Wishlist'}
        </Text>
        <Pressable
          onPress={() =>
            tab === 'shopping' ? setModalVisible(true) : navigation.navigate('WishlistDetail', {})
          }
          style={[
            styles.addBtn,
            { backgroundColor: tab === 'shopping' ? '#F97316' : '#9333EA' },
          ]}
        >
          <Ionicons name="add" size={26} color="#fff" />
        </Pressable>
      </View>

      <View style={[styles.tabContainer, { backgroundColor: colors.surfaceVariant }]}>
        <Pressable
          onPress={() => setTab('shopping')}
          style={[styles.tabItem, tab === 'shopping' && { backgroundColor: '#F97316' }]}
        >
          <Ionicons
            name="cart-outline"
            size={18}
            color={tab === 'shopping' ? '#fff' : colors.textSecondary}
          />
          <Text
            style={[
              styles.tabLabel,
              { color: tab === 'shopping' ? '#fff' : colors.textSecondary },
            ]}
          >
            Shopping
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('wishlist')}
          style={[styles.tabItem, tab === 'wishlist' && { backgroundColor: '#9333EA' }]}
        >
          <Ionicons
            name="gift-outline"
            size={18}
            color={tab === 'wishlist' ? '#fff' : colors.textSecondary}
          />
          <Text
            style={[
              styles.tabLabel,
              { color: tab === 'wishlist' ? '#fff' : colors.textSecondary },
            ]}
          >
            Wishlist
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom + 24, 60) }]}
        showsVerticalScrollIndicator={false}
      >
        {tab === 'shopping' ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterBar}>
              {['All', ...SHOPPING_CATEGORIES].map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setFilter(c)}
                  style={[
                    styles.chip,
                    { borderColor: colors.border },
                    filter === c && { backgroundColor: '#F59E0B', borderColor: '#F59E0B' },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: colors.textSecondary },
                      filter === c && { color: '#fff' },
                    ]}
                  >
                    {c}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {items.length === 0 ? (
              <EmptyState
                emoji="🛒"
                title="Shopping list is empty"
                subtitle="Add groceries or supplies for yourself or your shared space."
                actionLabel="Add Item"
                onAction={() => setModalVisible(true)}
              />
            ) : (
              <>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                  {remainingItems.length} REMAINING
                </Text>
                <View style={styles.itemList}>
                  {remainingItems
                    .filter((i) => filter === 'All' || i.category === filter)
                    .map(renderShoppingItem)}
                </View>

                {inCartItems.length > 0 && (
                  <View style={styles.completedSection}>
                    <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                      IN CART ({inCartItems.length})
                    </Text>
                    <View style={styles.itemList}>{inCartItems.map(renderShoppingItem)}</View>
                  </View>
                )}
              </>
            )}
          </>
        ) : wishlist.length === 0 ? (
          <EmptyState
            emoji="🎁"
            title="Wishlist is empty"
            subtitle="Save items, prices, and store links."
            actionLabel="Add Wishlist Item"
            onAction={() => navigation.navigate('WishlistDetail', {})}
          />
        ) : (
          <View style={styles.wishGrid}>{wishlist.map(renderWishItem)}</View>
        )}
      </ScrollView>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setModalVisible(false)} />
          <View
            style={[
              styles.modal,
              { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 20) },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>Add to Shopping List</Text>
            <Input value={name} onChangeText={setName} placeholder="Item name" label="Name" />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Input
                  value={quantity}
                  onChangeText={setQuantity}
                  placeholder="1"
                  label="Qty"
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Input value={unit} onChangeText={setUnit} placeholder="pcs, kg, L" label="Unit" />
              </View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
              {SHOPPING_CATEGORIES.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setCategory(c)}
                  style={[
                    styles.chip,
                    { borderColor: colors.border },
                    category === c && { backgroundColor: '#F97316', borderColor: '#F97316' },
                  ]}
                >
                  <Text
                    style={{
                      color: category === c ? '#fff' : colors.text,
                      fontSize: 13,
                      fontWeight: '600',
                    }}
                  >
                    {c}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                onPress={() => setModalVisible(false)}
                variant="outline"
                style={{ flex: 1 }}
              />
              <Button title="Add" onPress={saveItem} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 24, fontWeight: '800' },
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    padding: 5,
    borderRadius: 16,
    marginBottom: 18,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    gap: 8,
  },
  tabLabel: { fontSize: 14, fontWeight: '700' },
  scroll: { paddingHorizontal: 20 },
  filterBar: { flexDirection: 'row', marginBottom: 18 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    marginRight: 8,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontWeight: '700' },
  sectionTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 1.2, marginBottom: 10 },
  itemList: { gap: 10 },
  itemCard: { padding: 14, borderRadius: 18 },
  itemRow: { flexDirection: 'row', alignItems: 'center' },
  circle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  checkedIcon: { position: 'absolute' },
  itemContent: { flex: 1 },
  itemName: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  metaText: { fontSize: 12, fontWeight: '600' },
  qtyBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  qtyText: { fontSize: 12, fontWeight: '700' },
  completedSection: { marginTop: 24 },
  wishGrid: { gap: 12 },
  wishCard: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 20 },
  wishIconBg: {
    width: 46,
    height: 46,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  wishContent: { flex: 1 },
  wishTitle: { fontSize: 16, fontWeight: '700', marginBottom: 3 },
  wishPriceRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  wishPrice: { fontSize: 13, fontWeight: '800' },
  wishBy: { fontSize: 12, fontWeight: '600' },
  purchasedBadge: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  purchasedText: { color: '#059669', fontSize: 11, fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modal: { padding: 20, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  modalTitle: { fontSize: 20, fontWeight: '800', marginBottom: 16 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
});
