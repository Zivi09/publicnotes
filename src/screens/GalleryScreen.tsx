import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Image,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { AmbientBackdrop, EmptyState, LoadingSpinner, CategoryPill, Input, Button, GlassSurface } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useUploadsStore } from '../stores/uploadsStore';
import { UPLOAD_CATEGORIES } from '../config/constants';
import { LOCAL_GUEST_ID } from '../lib/storage';

export function GalleryScreen({ navigation, route }: any) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, activeSpaceId } = useAuthStore();
  const { uploads, loading, fetchUploads, addUpload, subscribe } = useUploadsStore();

  const [category, setCategory] = useState<string>('All');
  const [composerVisible, setComposerVisible] = useState(false);
  const [pickedUri, setPickedUri] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState<string>(UPLOAD_CATEGORIES[0]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchUploads(activeSpaceId);
  }, [activeSpaceId]);

  useEffect(() => {
    return subscribe(activeSpaceId);
  }, [activeSpaceId]);

  useEffect(() => {
    if (route.params?.openAdd) {
      pickImage();
    }
  }, [route.params?.openAdd]);

  const filtered =
    category === 'All'
      ? uploads
      : category === 'Favorites'
      ? uploads.filter((u) => u.favorited)
      : uploads.filter((u) => u.category === category);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow photo library access to share images.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (result.canceled || !result.assets?.[0]) return;

    const uri = result.assets[0].uri;
    const manipulated = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 1200 } }],
      { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
    );
    setPickedUri(manipulated.uri);
    setTitle('');
    setUploadCategory(UPLOAD_CATEGORIES[0]);
    setComposerVisible(true);
  };

  const confirmUpload = async () => {
    if (!pickedUri) return;
    setUploading(true);
    try {
      await addUpload(
        {
          spaceId: activeSpaceId ?? null,
          title: title.trim() || 'Shared Photo',
          category: uploadCategory,
          authorId: user?.id || LOCAL_GUEST_ID,
        },
        { uri: pickedUri, type: 'image/jpeg', name: `photo_${Date.now()}.jpg` }
      );
      setComposerVisible(false);
      setPickedUri(null);
    } finally {
      setUploading(false);
    }
  };

  if (loading && uploads.length === 0) return <LoadingSpinner />;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackdrop />
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 16, 52) }]}>
        <Text style={[styles.title, { color: colors.text }]}>Gallery</Text>
        <Text style={[styles.countText, { color: colors.textSecondary }]}>
          {uploads.length} {uploads.length === 1 ? 'photo' : 'photos'}
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chips}
      >
        {['All', 'Favorites', ...UPLOAD_CATEGORIES].map((c) => (
          <CategoryPill
            key={c}
            label={c}
            selected={category === c}
            onPress={() => setCategory(c)}
          />
        ))}
      </ScrollView>

      {filtered.length === 0 ? (
        <EmptyState
          emoji="🖼️"
          title="No photos yet"
          subtitle="Save or share photos in this space — works offline too."
          actionLabel="Add Photo"
          onAction={pickImage}
        />
      ) : (
        <FlatList
          data={filtered}
          numColumns={2}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Pressable
              style={styles.gridItem}
              onPress={() => navigation.navigate('UploadDetail', { upload: item })}
            >
              <Image source={{ uri: item.imageUrl }} style={styles.thumb} />
              {item.favorited && (
                <View style={[styles.favBadge, { backgroundColor: colors.primary }]}>
                  <Ionicons name="heart" size={12} color="#fff" />
                </View>
              )}
              <View style={styles.glassCaptionWrap}>
                <GlassSurface borderRadius={14} intensity={55} contentStyle={styles.glassCaptionInner}>
                  <Text style={[styles.thumbTitle, { color: colors.text }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={[styles.thumbCategory, { color: colors.textSecondary }]}>
                    {item.category}
                  </Text>
                </GlassSurface>
              </View>
            </Pressable>
          )}
          contentContainerStyle={[styles.list, { paddingBottom: 155 }]}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Modal
        visible={composerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setComposerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setComposerVisible(false)}
          />
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 20) },
            ]}
          >
            <View style={styles.sheetHandle} />
            <Text style={[styles.modalTitle, { color: colors.text }]}>Add Photo</Text>
            {pickedUri ? <Image source={{ uri: pickedUri }} style={styles.previewImg} /> : null}
            <Input
              label="Caption / Title"
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Weekend hike, Team lunch..."
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              {UPLOAD_CATEGORIES.map((c) => (
                <View key={c} style={{ marginRight: 8 }}>
                  <CategoryPill
                    label={c}
                    selected={uploadCategory === c}
                    onPress={() => setUploadCategory(c)}
                  />
                </View>
              ))}
            </ScrollView>
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                onPress={() => setComposerVisible(false)}
                variant="outline"
                style={{ flex: 1 }}
              />
              <Button
                title={uploading ? 'Saving...' : 'Save Photo'}
                onPress={confirmUpload}
                disabled={uploading}
                style={{ flex: 1 }}
              />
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
    alignItems: 'baseline',
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.4 },
  countText: { fontSize: 13, fontWeight: '600' },
  chipsScroll: { maxHeight: 44, marginBottom: 12 },
  chips: { gap: 8, paddingHorizontal: 20, alignItems: 'center' },
  list: { paddingHorizontal: 14 },
  gridItem: { flex: 1, margin: 5, aspectRatio: 0.92, maxWidth: '48%' },
  thumb: { width: '100%', height: '100%', borderRadius: 22 },
  favBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  glassCaptionWrap: {
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 8,
  },
  glassCaptionInner: {
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  thumbTitle: { fontSize: 12, fontWeight: '700' },
  thumbCategory: { fontSize: 10, fontWeight: '600', marginTop: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(20,18,16,0.42)', justifyContent: 'flex-end' },
  modalCard: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(120,113,108,0.35)',
    alignSelf: 'center',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 20, fontWeight: '800', marginBottom: 12 },
  previewImg: { width: '100%', height: 180, borderRadius: 16, marginBottom: 14 },
  modalActions: { flexDirection: 'row', gap: 12 },
});
