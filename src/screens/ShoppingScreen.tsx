import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Modal, Alert, Dimensions } from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { Avatar, Input, Button, LoadingSpinner } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useShoppingStore } from '../stores/shoppingStore';
import { useWishlistStore } from '../stores/wishlistStore';
import { SHOPPING_CATEGORIES } from '../config/constants';

const { width } = Dimensions.get('window');

const CATEGORY_ICONS: Record<string, string> = {
  Dairy: '🥛',
  Produce: '🥦',
  Meat: '🥩',
  Bakery: '🍞',
  General: '📦'
};

export function ShoppingScreen({ navigation }: any) {
  const { colors, theme } = useTheme();
  const { user, activeSpaceId } = useAuthStore();
  const { items, loading, fetchItems, addItem, updateItem, subscribe } = useShoppingStore();
  const { items: wishlist, fetchItems: fetchWishlist } = useWishlistStore();
  
  const [tab, setTab] = useState<'shopping' | 'wishlist'>('shopping');
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>('Dairy');
  const [quantity, setQuantity] = useState('1');
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    fetchItems(activeSpaceId as any);
    fetchWishlist(activeSpaceId as any);
  }, [activeSpaceId]);

  useEffect(() => {
    return subscribe(activeSpaceId as any);
  }, [activeSpaceId]);

  const toggleChecked = (id: string, checked: boolean) => updateItem(id, { checked: !checked });

  const remainingItems = items.filter(i => !i.checked);
  const inCartItems = items.filter(i => i.checked);

  const saveItem = async () => {
    if (!name.trim() || !user) return;
    try {
      await addItem({ 
        spaceId: activeSpaceId ?? "", 
        name: name.trim(), 
        quantity: parseInt(quantity) || 1, 
        category: category as any, 
        authorId: user.id 
      });
      setModalVisible(false);
      setName('');
    } catch (e) {
      Alert.alert('Error', 'Failed to add item');
    }
  };

  const renderShoppingItem = (item: any) => {
    const isDark = theme === 'dark';
    return (
      <Pressable 
        key={item.id} 
        onPress={() => toggleChecked(item.id, item.checked)}
        style={[styles.itemCard, { backgroundColor: isDark ? '#242031' : '#FFFFFF' }]}
      >
        <View style={styles.itemRow}>
          <View style={[styles.circle, { borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#D1D5DB' }]}>
            {item.checked && <Ionicons name="checkmark-circle" size={26} color="#10B981" style={styles.checkedIcon} />}
          </View>
          <View style={styles.itemContent}>
            <Text style={[styles.itemName, { color: colors.text }]}>{item.name}</Text>
            <View style={styles.itemMeta}>
              <Text style={styles.metaLabel}>{CATEGORY_ICONS[item.category] || '📦'}</Text>
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>{item.category} • by {item.expand?.authorId?.name?.split(' ')[0] ?? 'Partner'}</Text>
            </View>
          </View>
          <View style={[styles.qtyBadge, { backgroundColor: isDark ? '#2D293B' : '#F3F4F6' }]}>
            <Text style={[styles.qtyText, { color: colors.text }]}>{item.quantity} {item.unit || 'pcs'}</Text>
          </View>
        </View>
      </Pressable>
    );
  };

  const renderWishItem = (item: any) => {
    const isDark = theme === 'dark';
    return (
      <Pressable 
        key={item.id} 
        onPress={() => navigation.navigate('WishlistDetail', { item })}
        style={[styles.wishCard, { backgroundColor: isDark ? '#242031' : '#FFFFFF' }]}
      >
        <View style={[styles.wishIconBg, { backgroundColor: isDark ? '#2D293B' : '#FFF1F2' }]}>
          <Ionicons name="gift" size={24} color={isDark ? '#E91E8C' : '#FB7185'} />
        </View>
        <View style={styles.wishContent}>
          <Text style={[styles.wishTitle, { color: colors.text }]} numberOfLines={1}>{item.title}</Text>
          <View style={styles.wishPriceRow}>
            <Text style={[styles.wishPrice, { color: '#10B981' }]}>${item.price ?? '0'}</Text>
            <Text style={[styles.wishBy, { color: colors.textSecondary }]}>by {item.expand?.authorId?.name?.split(' ')[0] ?? 'Partner'}</Text>
          </View>
        </View>
        {item.purchased && (
          <View style={styles.purchasedBadge}>
            <Text style={styles.purchasedText}>Purchased</Text>
          </View>
        )}
        <View style={[styles.statusDot, { backgroundColor: item.purchased ? '#F59E0B' : '#EF4444' }]} />
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {tab === 'shopping' ? 'Shopping' : 'Wishlist'}
        </Text>
        <Pressable 
          onPress={() => tab === 'shopping' ? setModalVisible(true) : navigation.navigate('WishlistDetail', {})} 
          style={[styles.addBtn, { backgroundColor: tab === 'shopping' ? '#F97316' : '#9333EA' }]}
        >
          <Ionicons name="add" size={28} color="#fff" />
        </Pressable>
      </View>

      <View style={[styles.tabContainer, { backgroundColor: theme === 'dark' ? '#242031' : '#F3F4F6' }]}>
        <Pressable 
          onPress={() => setTab('shopping')} 
          style={[styles.tabItem, tab === 'shopping' && { backgroundColor: '#F97316' }]}
        >
          <Ionicons name="cart-outline" size={20} color={tab === 'shopping' ? '#fff' : colors.textSecondary} />
          <Text style={[styles.tabLabel, { color: tab === 'shopping' ? '#fff' : colors.textSecondary }]}>Shopping</Text>
        </Pressable>
        <Pressable 
          onPress={() => setTab('wishlist')} 
          style={[styles.tabItem, tab === 'wishlist' && { backgroundColor: '#9333EA' }]}
        >
          <Ionicons name="gift-outline" size={20} color={tab === 'wishlist' ? '#fff' : colors.textSecondary} />
          <Text style={[styles.tabLabel, { color: tab === 'wishlist' ? '#fff' : colors.textSecondary }]}>Wishlist</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {tab === 'shopping' ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterBar}>
               {['All', ...SHOPPING_CATEGORIES].map(c => (
                 <Pressable 
                    key={c} 
                    onPress={() => setFilter(c)}
                    style={[styles.chip, filter === c && { backgroundColor: '#F59E0B' }]}
                 >
                   <Text style={[styles.chipText, { color: colors.textSecondary }, filter === c && { color: '#fff' }]}>
                     {CATEGORY_ICONS[c]} {c}
                   </Text>
                 </Pressable>
               ))}
            </ScrollView>

            <View style={styles.sectionHeader}>
               <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{remainingItems.length} ITEMS REMAINING</Text>
            </View>
            <View style={styles.itemList}>
               {remainingItems.filter(i => filter === 'All' || i.category === filter).map(renderShoppingItem)}
            </View>

            {inCartItems.length > 0 && (
              <View style={styles.completedSection}>
                <View style={styles.completedHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>IN CART ({inCartItems.length})</Text>
                </View>
                <View style={styles.itemList}>
                  {inCartItems.map(item => (
                    <View key={item.id} style={[styles.inCartCard, { backgroundColor: theme === 'dark' ? 'rgba(255,255,255,0.02)' : '#F9FAFB' }]}>
                      <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                      <Text style={[styles.inCartText, { color: colors.textSecondary }]}>{item.name}</Text>
                      <Text style={[styles.inCartQty, { color: colors.textSecondary }]}>{item.quantity} {item.unit || 'pcs'}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </>
        ) : (
          <View style={styles.wishGrid}>
             {wishlist.map(renderWishItem)}
          </View>
        )}
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Add to list</Text>
            <Input value={name} onChangeText={setName} placeholder="Item name" label="Name" />
            <Input value={quantity} onChangeText={setQuantity} placeholder="Amount" label="Quantity" keyboardType="numeric" />
            <View style={styles.modalActions}>
              <Button title="Add to list" onPress={saveItem} style={{ flex: 1 }} />
              <Button title="Cancel" onPress={() => setModalVisible(false)} variant="outline" style={{ flex: 1 }} />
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
    paddingHorizontal: 24,
    paddingTop: 60,
    marginBottom: 24,
  },
  headerTitle: { fontSize: 32, fontWeight: '800' },
  addBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 24,
    padding: 6,
    borderRadius: 18,
    marginBottom: 24,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    gap: 8,
  },
  tabLabel: { fontSize: 14, fontWeight: '700' },
  scroll: { paddingHorizontal: 24, paddingBottom: 100 },
  filterBar: { flexDirection: 'row', marginBottom: 24 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginRight: 10,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  chipText: { fontSize: 14, fontWeight: '700' },
  sectionHeader: { marginBottom: 16 },
  sectionTitle: { fontSize: 13, fontWeight: '700', letterSpacing: 1 },
  itemList: { gap: 12 },
  itemCard: {
    padding: 16,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  itemRow: { flexDirection: 'row', alignItems: 'center' },
  circle: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  checkedIcon: { position: 'absolute' },
  itemContent: { flex: 1 },
  itemName: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  itemMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaLabel: { fontSize: 14 },
  metaText: { fontSize: 12, fontWeight: '600' },
  qtyBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  qtyText: { fontSize: 12, fontWeight: '800' },
  completedSection: { marginTop: 32 },
  completedHeader: { marginBottom: 16 },
  inCartCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    gap: 12,
    opacity: 0.6,
  },
  inCartText: { flex: 1, fontSize: 15, fontWeight: '600', textDecorationLine: 'line-through' },
  inCartQty: { fontSize: 13, fontWeight: '700' },
  wishGrid: { gap: 16 },
  wishCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  wishIconBg: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  wishContent: { flex: 1 },
  wishTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  wishPriceRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  wishPrice: { fontSize: 14, fontWeight: '800' },
  wishBy: { fontSize: 12, fontWeight: '600' },
  purchasedBadge: { backgroundColor: '#D1FAE5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, marginRight: 12 },
  purchasedText: { color: '#059669', fontSize: 11, fontWeight: '800' },
  statusDot: { width: 10, height: 10, borderRadius: 5, marginLeft: 8 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { padding: 24, borderTopLeftRadius: 32, borderTopRightRadius: 32 },
  modalTitle: { fontSize: 20, fontWeight: '800', marginBottom: 20 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 24 },
});
