import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Modal, Alert } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Card, Avatar, FAB, Input, Button, EmptyState, CategoryPill } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useShoppingStore } from '../stores/shoppingStore';
import { useWishlistStore } from '../stores/wishlistStore';
import { SHOPPING_CATEGORIES } from '../config/constants';

export function ShoppingScreen({ navigation }: any) {
  const { colors } = useTheme();
  const { user, activeSpaceId } = useAuthStore();
  const { items, loading, fetchItems, addItem, updateItem, deleteItem, subscribe } = useShoppingStore();
  const { items: wishlist, fetchItems: fetchWishlist } = useWishlistStore();
  const [tab, setTab] = useState<'shopping' | 'wishlist'>('shopping');
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [category, setCategory] = useState<(typeof SHOPPING_CATEGORIES)[number]>(SHOPPING_CATEGORIES[0]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchItems(activeSpaceId as any);
    fetchWishlist(activeSpaceId as any);
  }, [activeSpaceId]);
  useEffect(() => {
    return subscribe(activeSpaceId as any);
  }, [activeSpaceId]);

  const addShoppingItem = async () => {
    if (!name.trim() || !user) return;
    setSaving(true);
    const payload = { spaceId: activeSpaceId ?? "", name: name.trim(), quantity, category, notes: notes || undefined, authorId: user.id };
    console.log('Adding shopping item payload:', payload);
    try {
      await addItem(payload);
      setModalVisible(false);
      setName('');
      setQuantity(1);
      setNotes('');
    } catch (e: any) {
      console.error('Add Shopping Item Error:', e);
      console.error('Error Data:', JSON.stringify(e.data, null, 2));
      Alert.alert('Error', e?.message ?? 'Failed to add item');
    } finally {
      setSaving(false);
    }
  };

  const toggleChecked = (id: string, checked: boolean) => updateItem(id, { checked: !checked });

  const uncompleted = items.filter((i) => !i.checked);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Shopping & Wishlist</Text>
      <View style={styles.tabs}>
        <Pressable onPress={() => setTab('shopping')} style={[styles.tab, tab === 'shopping' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}>
          <Text style={[styles.tabText, { color: colors.text }]}>🛒 Shopping</Text>
        </Pressable>
        <Pressable onPress={() => setTab('wishlist')} style={[styles.tab, tab === 'wishlist' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}>
          <Text style={[styles.tabText, { color: colors.text }]}>⭐ Wishlist</Text>
        </Pressable>
      </View>
      {tab === 'shopping' && (
        <>
          {items.length === 0 ? (
            <EmptyState emoji="🛒" title="No items yet" subtitle="Add your first shopping item" actionLabel="Add Item" onAction={() => setModalVisible(true)} />
          ) : (
            <FlatList
              data={items}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <Card style={[styles.itemCard, item.checked && { opacity: 0.6 }]}>
                  <Pressable style={styles.itemRow} onPress={() => toggleChecked(item.id, item.checked)}>
                    <View style={[styles.checkbox, item.checked && { backgroundColor: colors.primary }]}>
                      {item.checked && <Text style={styles.check}>✓</Text>}
                    </View>
                    <View style={styles.itemBody}>
                      <Text style={[styles.itemName, { color: colors.text }, item.checked && styles.strike]}>{item.name}</Text>
                      <View style={styles.itemMeta}>
                        <CategoryPill label={item.category} />
                        <Text style={[styles.qty, { color: colors.textSecondary }]}>×{item.quantity}</Text>
                      </View>
                    </View>
                    <Avatar user={item.expand?.authorId ?? user} size={24} />
                  </Pressable>
                </Card>
              )}
              contentContainerStyle={styles.list}
            />
          )}
        </>
      )}
      {tab === 'wishlist' && (
        <FlatList
          data={wishlist}
          keyExtractor={(item) => item.id}
          numColumns={2}
          renderItem={({ item }) => (
            <Card style={styles.wishCard} onPress={() => navigation.navigate('WishlistDetail', { item })}>
              <Text style={[styles.wishTitle, { color: colors.text }]} numberOfLines={2}>{item.title}</Text>
              {item.price != null && <Text style={[styles.wishPrice, { color: colors.primary }]}>${item.price}</Text>}
              <Avatar user={item.expand?.authorId ?? user} size={20} />
            </Card>
          )}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<EmptyState emoji="⭐" title="Nothing on wishlist yet" actionLabel="Add to Wishlist" onAction={() => navigation.navigate('WishlistDetail', {})} />}
        />
      )}
      <FAB onPress={() => tab === 'shopping' ? setModalVisible(true) : navigation.navigate('WishlistDetail', {})} icon="➕" />

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: colors.background }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Add to list</Text>
            <Input label="Item name" value={name} onChangeText={setName} placeholder="e.g. Milk" />
            <View style={styles.quantityRow}>
              <Text style={[styles.label, { color: colors.text }]}>Quantity</Text>
              <View style={styles.quantityBtns}>
                <Pressable onPress={() => setQuantity((q) => Math.max(1, q - 1))} style={[styles.qtyBtn, { backgroundColor: colors.primary }]}>
                  <Text style={styles.qtyBtnText}>−</Text>
                </Pressable>
                <Text style={[styles.qtyVal, { color: colors.text }]}>{quantity}</Text>
                <Pressable onPress={() => setQuantity((q) => q + 1)} style={[styles.qtyBtn, { backgroundColor: colors.primary }]}>
                  <Text style={styles.qtyBtnText}>+</Text>
                </Pressable>
              </View>
            </View>
            <Input label="Notes" value={notes} onChangeText={setNotes} placeholder="Optional" />
            <View style={styles.catRow}>
              {SHOPPING_CATEGORIES.map((c) => (
                <CategoryPill key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
              ))}
            </View>
            <Button title="Add to List" onPress={addShoppingItem} disabled={saving} style={styles.saveBtn} />
            <Button title="Cancel" onPress={() => setModalVisible(false)} variant="outline" />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: 24, fontWeight: '700', margin: 16 },
  tabs: { flexDirection: 'row', paddingHorizontal: 16, marginBottom: 12 },
  tab: { paddingVertical: 8, marginRight: 24 },
  tabText: { fontSize: 16, fontWeight: '500' },
  list: { padding: 16, paddingBottom: 100 },
  itemCard: { marginBottom: 8 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  checkbox: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#ccc', justifyContent: 'center', alignItems: 'center' },
  check: { color: '#fff', fontSize: 12, fontWeight: '700' },
  itemBody: { flex: 1 },
  itemName: { fontSize: 16, fontWeight: '500' },
  strike: { textDecorationLine: 'line-through' },
  itemMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  qty: { fontSize: 12 },
  wishCard: { flex: 1, margin: 4, minHeight: 100 },
  wishTitle: { fontSize: 14, fontWeight: '600', marginBottom: 4 },
  wishPrice: { fontSize: 12, marginBottom: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: 16 },
  label: { marginBottom: 8 },
  quantityRow: { marginBottom: 16 },
  quantityBtns: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qtyBtn: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  qtyBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  qtyVal: { fontSize: 18, minWidth: 24, textAlign: 'center' },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  saveBtn: { marginBottom: 8 },
});
