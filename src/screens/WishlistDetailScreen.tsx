import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Image } from 'react-native';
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
    const [category, setCategory] = useState(existing?.category ?? SHOPPING_CATEGORIES[0]);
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
        setSaving(true);
        const payload = {
            spaceId: activeSpaceId ?? "",
            title: title.trim(),
            description,
            price: price ? parseFloat(price) : undefined,
            url,
            category,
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

    return (
        <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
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
                <View style={{ width: 16 }} />
                <View style={{ flex: 2 }}>
                    <Input label="URL" value={url} onChangeText={setUrl} placeholder="Link to product" />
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
    save: { marginTop: 16, marginBottom: 32 },
});
