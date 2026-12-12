import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Linking } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Input, Button } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useWishlistStore } from '../stores/wishlistStore';
import { SHOPPING_CATEGORIES } from '../config/constants';
import { LOCAL_GUEST_ID } from '../lib/storage';
import type { WishlistItem } from '../types';

export function WishlistDetailScreen({ route, navigation }: any) {
  const { colors } = useTheme();
  const { user, activeSpaceId } = useAuthStore();
  const { addItem, updateItem, deleteItem } = useWishlistStore();
  const existing = route.params?.item as WishlistItem | undefined;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [price, setPrice] = useState(existing?.price?.toString() ?? '');
  const [url, setUrl] = useState(existing?.url ?? '');
  const [purchased, setPurchased] = useState(Boolean(existing?.purchased));
  const [category, setCategory] = useState(() => {
    if (!existing) return SHOPPING_CATEGORIES[0];
    return SHOPPING_CATEGORIES.includes(existing.category as any) ? existing.category : 'Other';
  });
  const [customCategory, setCustomCategory] = useState(() => {
    if (!existing) return '';
    return SHOPPING_CATEGORIES.includes(existing.category as any) ? '' : existing.category;
  });
  const [saving, setSaving] = useState(false);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    navigation.setOptions({
      title: existing ? 'Edit Item' : 'Add to Wishlist',
      headerRight: existing
        ? () => (
            <Pressable
              onPress={() => {
                Alert.alert('Delete item', 'Are you sure?', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                      await deleteItem(existing.id);
                      navigation.goBack();
                    },
                  },
                ]);
              }}
            >
              <Text style={{ color: colors.error, fontWeight: '700', marginRight: 12 }}>
                Delete
              </Text>
            </Pressable>
          )
        : undefined,
    });
  }, [existing]);

  const save = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a title');
      return;
    }
    const finalCategory = category === 'Other' ? customCategory.trim() || 'Other' : category;

    setSaving(true);
    const payload: Partial<WishlistItem> = {
      spaceId: activeSpaceId ?? null,
      title: title.trim(),
      description: description.trim() || undefined,
      price: price ? parseFloat(price) : undefined,
      url: url.trim() || undefined,
      category: finalCategory,
      purchased,
      authorId: user?.id || LOCAL_GUEST_ID,
    };

    try {
      if (existing) {
        await updateItem(existing.id, payload);
      } else {
        await addItem(payload);
      }
      navigation.goBack();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to save item');
    } finally {
      setSaving(false);
    }
  };

  const fetchMetadata = async () => {
    if (!url.trim()) return;
    let validUrl = url.trim().replace(/\s/g, '');
    if (!validUrl.match(/^[a-zA-Z]+:\/\//)) {
      validUrl = 'https://' + validUrl;
    }

    setFetching(true);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const response = await fetch(validUrl, {
        signal: controller.signal,
        headers: {
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      clearTimeout(timeoutId);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);

      const html = await response.text();
      const findTitle = () => {
        const og = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
        if (og) return og[1];
        const meta = html.match(/<meta[^>]+name=["']title["'][^>]+content=["']([^"']+)["']/i);
        if (meta) return meta[1];
        const tag = html.match(/<title>([^<]+)<\/title>/i);
        return tag ? tag[1] : null;
      };
      const findDesc = () => {
        const og = html.match(
          /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i
        );
        if (og) return og[1];
        const meta = html.match(
          /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i
        );
        return meta ? meta[1] : null;
      };
      const findPrice = () => {
        const ogPrice =
          html.match(/<meta[^>]+property=["']product:price:amount["'][^>]+content=["']([^"']+)["']/i) ||
          html.match(/<meta[^>]+name=["']twitter:data1["'][^>]+value=["']([^"']+)["']/i);
        if (ogPrice) return ogPrice[1].replace(/[^\d.]/g, '');
        const jsonPrice = html.match(/"price":\s*"?([\d.]+)"?/i);
        return jsonPrice ? jsonPrice[1] : null;
      };

      const t = findTitle();
      const d = findDesc();
      const p = findPrice();

      if (t && !title) setTitle(t.trim());
      if (d && !description) setDescription(d.trim());
      if (p && !price) setPrice(p.trim());

      Alert.alert(
        t || p ? 'Success' : 'Limited Results',
        t || p ? 'Details auto-filled!' : 'Could not extract details from this URL.'
      );
    } catch {
      Alert.alert('Scraping Error', 'Could not fetch details automatically.');
    } finally {
      setFetching(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Input label="Title" value={title} onChangeText={setTitle} placeholder="What do you want?" />

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Input
            label="Price"
            value={price}
            onChangeText={setPrice}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />
        </View>
        <View style={{ width: 12 }} />
        <View style={{ flex: 2 }}>
          <Input
            label="Product URL"
            value={url}
            onChangeText={setUrl}
            placeholder="https://..."
          />
          {url.trim() ? (
            <View style={styles.urlActions}>
              <Pressable
                onPress={fetchMetadata}
                disabled={fetching}
                style={[
                  styles.urlBtn,
                  { backgroundColor: colors.primary + '20', borderWidth: 1, borderColor: colors.primary },
                ]}
              >
                <Text style={[styles.urlBtnText, { color: colors.primary }]}>
                  {fetching ? 'Fetching...' : 'Auto-fill'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  const u = url.trim().startsWith('http') ? url.trim() : `https://${url.trim()}`;
                  Linking.openURL(u).catch(() => Alert.alert('Error', 'Could not open link'));
                }}
                style={[styles.urlBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={styles.urlBtnText}>Open</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>

      <Text style={[styles.label, { color: colors.textSecondary }]}>Category</Text>
      <View style={styles.categories}>
        {SHOPPING_CATEGORIES.map((c) => (
          <Pressable
            key={c}
            onPress={() => setCategory(c)}
            style={[
              styles.catBtn,
              { backgroundColor: category === c ? colors.primary : colors.surface },
            ]}
          >
            <Text style={{ color: category === c ? colors.white : colors.text }}>{c}</Text>
          </Pressable>
        ))}
      </View>

      {category === 'Other' && (
        <Input
          placeholder="Type custom category..."
          value={customCategory}
          onChangeText={setCustomCategory}
        />
      )}

      <Input
        label="Notes / Description"
        value={description}
        onChangeText={setDescription}
        placeholder="Size, color, etc."
        multiline
        numberOfLines={4}
        style={{ minHeight: 80, textAlignVertical: 'top' }}
      />

      {existing && (
        <Pressable
          onPress={() => setPurchased(!purchased)}
          style={[
            styles.purchasedToggle,
            { backgroundColor: purchased ? '#D1FAE5' : colors.surface },
          ]}
        >
          <Text style={{ color: purchased ? '#059669' : colors.text, fontWeight: '700' }}>
            {purchased ? '✓ Marked as Purchased' : 'Mark as Purchased'}
          </Text>
        </Pressable>
      )}

      <Button
        title={saving ? 'Saving...' : 'Save to Wishlist'}
        onPress={save}
        disabled={saving}
        style={styles.save}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  label: { marginBottom: 8, fontSize: 13, fontWeight: '600', textTransform: 'uppercase' },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  catBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  urlActions: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  urlBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  urlBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  purchasedToggle: {
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 8,
  },
  save: { marginTop: 12, marginBottom: 32 },
});
