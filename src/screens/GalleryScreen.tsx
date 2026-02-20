import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { useTheme } from '../theme/ThemeContext';
import { Card, FAB, EmptyState, LoadingSpinner, CategoryPill } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useUploadsStore } from '../stores/uploadsStore';
import { getFileUrl } from '../lib/pocketbase';
import { pb } from '../lib/pocketbase';
import { UPLOAD_CATEGORIES } from '../config/constants';
import type { Upload } from '../types';

export function GalleryScreen({ navigation }: any) {
  const { colors } = useTheme();
  const { user, activeSpaceId } = useAuthStore();
  const { uploads, loading, fetchUploads, addUpload, subscribe } = useUploadsStore();
  const [category, setCategory] = useState<string>('All');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchUploads(activeSpaceId as any);
  }, [activeSpaceId]);
  useEffect(() => {
    return subscribe(activeSpaceId as any);
  }, [activeSpaceId]);

  const filtered = category === 'All' ? uploads : uploads.filter((u) => u.category === category);

  const pickAndUpload = async () => {
    if (!user) return;
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    if (result.canceled) return;
    setUploading(true);
    try {
      const uri = result.assets[0].uri;
      const manipulated = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: 1200 } }], { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG });
      await addUpload(
        { spaceId: activeSpaceId ?? "", title: 'Upload', category: UPLOAD_CATEGORIES[0], authorId: user.id },
        { uri: manipulated.uri, type: 'image/jpeg', name: 'photo.jpg' }
      );
    } finally {
      setUploading(false);
    }
  };

  const getImageUrl = (u: Upload) => getFileUrl({ id: u.id, collectionId: 'uploads' } as any, u.image);

  if (loading && uploads.length === 0) return <LoadingSpinner />;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Our Memories</Text>
      <View style={styles.chips}>
        {['All', ...UPLOAD_CATEGORIES].map((c) => (
          <CategoryPill key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
        ))}
      </View>
      {filtered.length === 0 ? (
        <EmptyState emoji="📷" title="No photos yet" subtitle="Upload your first memory" actionLabel="Upload" onAction={pickAndUpload} />
      ) : (
        <FlatList
          data={filtered}
          numColumns={2}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Pressable style={styles.gridItem} onPress={() => navigation.navigate('UploadDetail', { upload: item })}>
              <Image source={{ uri: getImageUrl(item) }} style={styles.thumb} />
              <View style={styles.thumbOverlay}>
                <CategoryPill label={item.category} />
                <Text style={styles.thumbTitle} numberOfLines={1}>{item.title}</Text>
              </View>
            </Pressable>
          )}
          contentContainerStyle={styles.list}
        />
      )}
      <FAB onPress={pickAndUpload} icon="📸" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: 24, fontWeight: '700', margin: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, marginBottom: 12 },
  list: { padding: 8, paddingBottom: 100 },
  gridItem: { flex: 1, margin: 4, aspectRatio: 1 },
  thumb: { width: '100%', height: '100%', borderRadius: 12 },
  thumbOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 8, backgroundColor: 'rgba(0,0,0,0.5)', borderBottomLeftRadius: 12, borderBottomRightRadius: 12 },
  thumbTitle: { color: '#fff', fontSize: 12, fontWeight: '600' },
});
