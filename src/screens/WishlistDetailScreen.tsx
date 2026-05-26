import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Linking } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../theme/ThemeContext';
import { Input, Button, Card } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useWishlistStore } from '../stores/wishlistStore';
import { SHOPPING_CATEGORIES } from '../config/constants';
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
    const [category, setCategory] = useState(() => {
        if (!existing) return SHOPPING_CATEGORIES[0];
        return SHOPPING_CATEGORIES.includes(existing.category as any) ? existing.category : 'Other';
    });
    const [customCategory, setCustomCategory] = useState(() => {
        if (!existing) return '';
        return SHOPPING_CATEGORIES.includes(existing.category as any) ? '' : existing.category;
    });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        navigation.setOptions({
            title: existing ? 'Edit Item' : 'Add to Wishlist',
            headerRight: existing
                ? () => (
                    <Pressable
                        onPress={async () => {
                            Alert.alert('Delete item', 'Are you sure?', [
                                { text: 'Cancel', style: 'cancel' },
                                {
                                    text: 'Delete', style: 'destructive', onPress: async () => {
                                        await deleteItem(existing.id);
                                        navigation.goBack();
                                    }
                                },
                            ]);
                        }}
                    >
                        <Text style={{ color: colors.error, marginRight: 16 }}>Delete</Text>
                    </Pressable>
                )
                : undefined,
        });
    }, [existing]);

    const save = async () => {
        if (!title.trim() || !user) {
            Alert.alert('Error', 'Please enter a title');
            return;
        }
        const finalCategory = category === 'Other' ? (customCategory.trim() || 'Other') : category;
        
        setSaving(true);
        const payload = {
            spaceId: activeSpaceId ?? "",
            title: title.trim(),
            description,
            price: price ? parseFloat(price) : undefined,
            url,
            category: finalCategory,
            authorId: user.id,
        };

        console.log('Saving wishlist item:', payload);
        try {
            if (existing) {
                await updateItem(existing.id, payload);
            } else {
                await addItem(payload);
            }
            navigation.goBack();
        } catch (e: any) {
            console.error('Save Wishlist Error:', e);
            Alert.alert('Error', e?.message ?? 'Failed to save item');
        } finally {
            setSaving(false);
        }
    };

    const [fetching, setFetching] = useState(false);

    const fetchMetadata = async () => {
        if (!url.trim()) return;
        
        // Ensure URL has protocol
        let validUrl = url.trim().replace(/\s/g, '');
        if (!validUrl.match(/^[a-zA-Z]+:\/\//)) {
            validUrl = 'https://' + validUrl;
        }

        console.log('Attempting to fetch metadata from:', validUrl);
        setFetching(true);
        
        try {
            // Use a short timeout to prevent hanging
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 8000);

            const response = await fetch(validUrl, {
                signal: controller.signal,
                headers: {
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.9',
                    'Cache-Control': 'no-cache',
                    'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1'
                }
            });
            
            clearTimeout(timeoutId);

            if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
            
            const html = await response.text();
            
            // 1. Extract Title
            const findTitle = () => {
                const og = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
                if (og) return og[1];
                const meta = html.match(/<meta[^>]+name=["']title["'][^>]+content=["']([^"']+)["']/i);
                if (meta) return meta[1];
                const tag = html.match(/<title>([^<]+)<\/title>/i);
                if (tag) return tag[1];
                return null;
            };

            // 2. Extract Description
            const findDesc = () => {
                const og = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
                if (og) return og[1];
                const meta = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
                if (meta) return meta[1];
                return null;
            };

            // 3. Extract Price
            const findPrice = () => {
                // Look for common price patterns in meta tags
                const ogPrice = html.match(/<meta[^>]+property=["']product:price:amount["'][^>]+content=["']([^"']+)["']/i) ||
                                html.match(/<meta[^>]+name=["']twitter:data1["'][^>]+value=["']([^"']+)["']/i);
                if (ogPrice) return ogPrice[1].replace(/[^\d\.]/g, '');

                // Look for price in JSON-LD or script tags (crude but effective)
                const jsonPrice = html.match(/"price":\s*"?([\d\.]+)"?/i);
                if (jsonPrice) return jsonPrice[1];

                return null;
            };

            const t = findTitle();
            const d = findDesc();
            const p = findPrice();

            if (t && !title) setTitle(t.trim());
            if (d && !description) setDescription(d.trim());
            if (p && !price) setPrice(p.trim());

            if (!t && !p) {
                Alert.alert('Limited Results', 'The site is protected or unusual. We couldn\'t find much info.');
            } else {
                Alert.alert('Success', 'Information auto-filled!');
            }
        } catch (e: any) {
            console.error('Metadata fetch failed:', e);
            let msg = 'Could not fetch details automatically.';
            if (e.name === 'AbortError') msg = 'Request timed out. The site is slow or blocking us.';
            Alert.alert('Scraping Error', msg);
        } finally {
            setFetching(false);
        }
    };

    return (
        <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
            <Input 
                label="Title" 
                value={title} 
                onChangeText={setTitle} 
                placeholder="What do you want?" 
            />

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
                <View style={{ width: 16 }} />
                <View style={{ flex: 2 }}>
                    <Input
                        label="Product URL"
                        value={url}
                        onChangeText={setUrl}
                        onBlur={fetchMetadata}
                        placeholder="https://... store or product link"
                    />
                    {url.trim() ? (
                        <View style={styles.urlActions}>
                            <Pressable
                                onPress={fetchMetadata}
                                disabled={fetching}
                                style={[styles.urlBtn, { backgroundColor: colors.primary + '30', borderWidth: 1, borderColor: colors.primary }]}
                            >
                                <Text style={[styles.urlBtnText, { color: colors.primary }]}>
                                    {fetching ? 'fetching...' : 'Auto-fill'}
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
                        style={[styles.catBtn, { backgroundColor: category === c ? colors.primary : colors.surface }]}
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
                    style={{ marginBottom: 16 }}
                />
            )}

            <Input
                label="Notes/Description"
                value={description}
                onChangeText={setDescription}
                placeholder="Size, color, etc."
                multiline
                numberOfLines={4}
                style={{ minHeight: 80, textAlignVertical: 'top' }}
            />

            <Button title="Save to Wishlist" onPress={save} disabled={saving} style={styles.save} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: { padding: 16 },
    row: { flexDirection: 'row', alignItems: 'flex-start' },
    label: { marginBottom: 8, fontSize: 14 },
    categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  catBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  urlActions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  urlBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  urlBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  save: { marginTop: 16, marginBottom: 32 },
});
