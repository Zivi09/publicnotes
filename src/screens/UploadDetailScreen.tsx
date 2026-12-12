import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { Input, Button, CategoryPill } from '../components';
import { useUploadsStore } from '../stores/uploadsStore';
import { UPLOAD_CATEGORIES } from '../config/constants';
import type { Upload } from '../types';

export function UploadDetailScreen({ route, navigation }: any) {
  const { colors } = useTheme();
  const { updateUpload, deleteUpload } = useUploadsStore();
  const upload = route.params?.upload as Upload | undefined;

  const [title, setTitle] = useState(upload?.title || '');
  const [description, setDescription] = useState(upload?.description || '');
  const [category, setCategory] = useState(upload?.category || UPLOAD_CATEGORIES[0]);
  const [favorited, setFavorited] = useState(Boolean(upload?.favorited));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!upload) return;
    navigation.setOptions({
      title: upload.title || 'Photo',
      headerRight: () => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginRight: 8 }}>
          <Pressable
            onPress={() => {
              const next = !favorited;
              setFavorited(next);
              updateUpload(upload.id, { favorited: next });
            }}
          >
            <Ionicons
              name={favorited ? 'heart' : 'heart-outline'}
              size={22}
              color={favorited ? colors.primary : colors.text}
            />
          </Pressable>
          <Pressable
            onPress={() => {
              Alert.alert('Delete photo', 'Remove this photo from the space?', [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: async () => {
                    await deleteUpload(upload.id);
                    navigation.goBack();
                  },
                },
              ]);
            }}
          >
            <Ionicons name="trash-outline" size={21} color={colors.error} />
          </Pressable>
        </View>
      ),
    });
  }, [upload, favorited]);

  if (!upload) {
    return (
      <View style={[styles.empty, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Photo not found</Text>
      </View>
    );
  }

  const save = async () => {
    setSaving(true);
    try {
      await updateUpload(upload.id, {
        title: title.trim() || 'Shared Photo',
        description: description.trim() || undefined,
        category,
        favorited,
      });
      navigation.goBack();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Image source={{ uri: upload.imageUrl }} style={styles.image} resizeMode="cover" />

      {upload.author?.name ? (
        <Text style={[styles.meta, { color: colors.textSecondary }]}>
          Shared by {upload.author.name} • {new Date(upload.created).toLocaleDateString()}
        </Text>
      ) : null}

      <Input label="Title" value={title} onChangeText={setTitle} placeholder="Photo title" />

      <Text style={[styles.label, { color: colors.textSecondary }]}>Category</Text>
      <View style={styles.chips}>
        {UPLOAD_CATEGORIES.map((c) => (
          <CategoryPill
            key={c}
            label={c}
            selected={category === c}
            onPress={() => setCategory(c)}
          />
        ))}
      </View>

      <Input
        label="Notes"
        value={description}
        onChangeText={setDescription}
        placeholder="Add a caption or story..."
        multiline
        numberOfLines={4}
        style={{ minHeight: 90, textAlignVertical: 'top' }}
      />

      <Button
        title={saving ? 'Saving...' : 'Save Changes'}
        onPress={save}
        disabled={saving}
        style={styles.saveBtn}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: 16, paddingBottom: 40 },
  image: { width: '100%', height: 320, borderRadius: 20, marginBottom: 14 },
  meta: { fontSize: 12, fontWeight: '600', marginBottom: 14 },
  label: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  saveBtn: { marginTop: 12 },
});
