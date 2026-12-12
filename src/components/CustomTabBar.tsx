import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  Keyboard,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { GlassSurface } from './GlassSurface';
import { useAuthStore } from '../stores/authStore';
import { useNotesStore } from '../stores/notesStore';
import { useTodosStore } from '../stores/todosStore';
import { useMemosStore } from '../stores/memosStore';
import { useUploadsStore } from '../stores/uploadsStore';

function spaceIconName(type?: string): keyof typeof Ionicons.glyphMap {
  if (type === 'Couple') return 'heart-outline';
  if (type === 'Family') return 'home-outline';
  if (type === 'Friends') return 'people-outline';
  if (type === 'Work') return 'briefcase-outline';
  return 'sparkles-outline';
}

export function CustomTabBar({ state, descriptors, navigation }: any) {
  const { colors, theme, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();

  const { user, isGuest, space, mySpaces, activeSpaceId, setActiveSpace, pendingSyncCount } =
    useAuthStore();
  const notes = useNotesStore((s) => s.notes);
  const todos = useTodosStore((s) => s.todos);
  const memos = useMemosStore((s) => s.memos);
  const uploads = useUploadsStore((s) => s.uploads);

  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [spaceSheetVisible, setSpaceSheetVisible] = useState(false);
  const [searchSheetVisible, setSearchSheetVisible] = useState(false);
  const [quickAddVisible, setQuickAddVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const currentRouteName = state.routes[state.index]?.name || 'Home';

  const handleContextualAdd = () => {
    if (currentRouteName === 'Notes') {
      navigation.navigate('NoteDetail', {});
    } else if (currentRouteName === 'ToDo') {
      navigation.navigate('ToDo', { openAdd: Date.now() });
    } else if (currentRouteName === 'Gallery') {
      navigation.navigate('Gallery', { openAdd: Date.now() });
    } else if (currentRouteName === 'Memos') {
      navigation.navigate('Memos', { focusInput: Date.now() });
    } else {
      setQuickAddVisible(true);
    }
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { notes: [], todos: [], memos: [], uploads: [] };
    return {
      notes: notes
        .filter((n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
        .slice(0, 5),
      todos: todos
        .filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            (t.description || '').toLowerCase().includes(q)
        )
        .slice(0, 5),
      memos: memos.filter((m) => m.content.toLowerCase().includes(q)).slice(0, 5),
      uploads: uploads
        .filter(
          (u) =>
            u.title.toLowerCase().includes(q) || u.category.toLowerCase().includes(q)
        )
        .slice(0, 4),
    };
  }, [searchQuery, notes, todos, memos, uploads]);

  if (keyboardVisible) {
    return null;
  }

  const activeSpaceLabel = space ? space.name : 'Personal';

  return (
    <>
      <View style={[styles.dockWrapper, { bottom: Math.max(insets.bottom, 10) }]}>
        {/* Slim Safari-style Liquid Glass Address & Quick-Add Row */}
        <View style={styles.utilityRow}>
          <GlassSurface borderRadius={22} style={styles.addressGlass} contentStyle={styles.addressInner}>
            <Pressable
              onPress={() => setSpaceSheetVisible(true)}
              style={styles.spaceSegment}
            >
              <Ionicons
                name={space ? spaceIconName(space.type) : 'person-outline'}
                size={15}
                color={colors.primary}
              />
              <Text style={[styles.spacePillText, { color: colors.text }]} numberOfLines={1}>
                {activeSpaceLabel}
              </Text>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor:
                      pendingSyncCount > 0
                        ? colors.warning
                        : isGuest
                        ? colors.textSecondary
                        : colors.success,
                  },
                ]}
              />
              <Ionicons name="chevron-expand-outline" size={14} color={colors.textSecondary} />
            </Pressable>

            <View style={[styles.hairlineDivider, { backgroundColor: colors.border }]} />

            <Pressable
              onPress={() => setSearchSheetVisible(true)}
              style={styles.searchSegment}
              accessibilityLabel="Search active space"
            >
              <Feather name="search" size={16} color={colors.text} />
            </Pressable>
          </GlassSurface>

          <Pressable onPress={handleContextualAdd} accessibilityLabel="Quick add">
            <GlassSurface borderRadius={22} style={styles.addGlass} contentStyle={styles.addInner}>
              <Ionicons name="add" size={22} color={colors.primary} />
            </GlassSurface>
          </Pressable>
        </View>

        {/* Liquid Glass Bottom Tab Capsule */}
        <GlassSurface borderRadius={28} contentStyle={styles.tabBarInner}>
          {state.routes.map((route: any, index: number) => {
            const { options } = descriptors[route.key];
            const label =
              options.tabBarLabel !== undefined
                ? options.tabBarLabel
                : options.title !== undefined
                ? options.title
                : route.name;

            const isFocused = state.index === index;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';
            if (route.name === 'Home') iconName = isFocused ? 'home' : 'home-outline';
            else if (route.name === 'Notes')
              iconName = isFocused ? 'document-text' : 'document-text-outline';
            else if (route.name === 'ToDo')
              iconName = isFocused ? 'checkmark-circle' : 'checkmark-circle-outline';
            else if (route.name === 'Memos')
              iconName = isFocused ? 'chatbubbles' : 'chatbubbles-outline';
            else if (route.name === 'Gallery')
              iconName = isFocused ? 'images' : 'images-outline';

            return (
              <TouchableOpacity
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                onPress={onPress}
                style={styles.tabItem}
              >
                <View
                  style={[
                    styles.innerTab,
                    isFocused && { backgroundColor: colors.primaryLight },
                  ]}
                >
                  <Ionicons
                    name={iconName}
                    size={20}
                    color={isFocused ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.label,
                      { color: isFocused ? colors.primary : colors.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {label}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </GlassSurface>
      </View>

      {/* Bottom Sheet: Space Switcher & Tools */}
      <Modal
        visible={spaceSheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSpaceSheetVisible(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setSpaceSheetVisible(false)}
          />
          <View
            style={[
              styles.sheetCard,
              { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 20) },
            ]}
          >
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeaderRow}>
              <View>
                <Text style={[styles.sheetTitle, { color: colors.text }]}>Spaces</Text>
                <Text style={[styles.sheetSub, { color: colors.textSecondary }]}>
                  {isGuest ? 'Offline Personal Mode' : user?.name || user?.email}
                </Text>
              </View>
              <View style={styles.sheetHeaderTools}>
                <Pressable
                  onPress={toggleTheme}
                  style={[styles.toolCircle, { backgroundColor: colors.surfaceVariant }]}
                >
                  <Ionicons
                    name={theme === 'dark' ? 'sunny-outline' : 'moon-outline'}
                    size={18}
                    color={colors.text}
                  />
                </Pressable>
                <Pressable
                  onPress={() => {
                    setSpaceSheetVisible(false);
                    navigation.navigate('Settings');
                  }}
                  style={[styles.toolCircle, { backgroundColor: colors.surfaceVariant }]}
                >
                  <Ionicons name="settings-outline" size={18} color={colors.text} />
                </Pressable>
              </View>
            </View>

            <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
              <Pressable
                onPress={() => {
                  setActiveSpace(null);
                  setSpaceSheetVisible(false);
                }}
                style={[
                  styles.spaceRow,
                  {
                    backgroundColor: !activeSpaceId
                      ? colors.primaryLight
                      : colors.surfaceVariant,
                  },
                ]}
              >
                <View style={[styles.spaceIconWrap, { backgroundColor: colors.surface }]}>
                  <Ionicons name="person-outline" size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.spaceRowName, { color: colors.text }]}>Personal Space</Text>
                  <Text style={[styles.spaceRowMeta, { color: colors.textSecondary }]}>
                    Private • Saved locally & offline ready
                  </Text>
                </View>
                {!activeSpaceId && (
                  <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                )}
              </Pressable>

              {mySpaces.map((s) => (
                <Pressable
                  key={s.id}
                  onPress={() => {
                    setActiveSpace(s.id);
                    setSpaceSheetVisible(false);
                  }}
                  style={[
                    styles.spaceRow,
                    {
                      backgroundColor:
                        activeSpaceId === s.id ? colors.primaryLight : colors.surfaceVariant,
                    },
                  ]}
                >
                  <View style={[styles.spaceIconWrap, { backgroundColor: colors.surface }]}>
                    <Ionicons name={spaceIconName(s.type)} size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.spaceRowName, { color: colors.text }]}>{s.name}</Text>
                    <Text style={[styles.spaceRowMeta, { color: colors.textSecondary }]}>
                      {s.type} • {s.members?.length || 1} member
                      {(s.members?.length || 1) === 1 ? '' : 's'}
                    </Text>
                  </View>
                  {activeSpaceId === s.id && (
                    <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                  )}
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.sheetActions}>
              {isGuest ? (
                <Pressable
                  onPress={() => {
                    setSpaceSheetVisible(false);
                    navigation.navigate('Login');
                  }}
                  style={[styles.primarySheetBtn, { backgroundColor: colors.primary }]}
                >
                  <Ionicons name="cloud-outline" size={18} color="#fff" />
                  <Text style={styles.primarySheetBtnText}>Sign In for Shared Spaces</Text>
                </Pressable>
              ) : (
                <>
                  <Pressable
                    onPress={() => {
                      setSpaceSheetVisible(false);
                      navigation.navigate('Pairing', { initialStep: 'create' });
                    }}
                    style={[styles.secondarySheetBtn, { backgroundColor: colors.surfaceVariant }]}
                  >
                    <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
                    <Text style={[styles.secondarySheetBtnText, { color: colors.text }]}>
                      New Space
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setSpaceSheetVisible(false);
                      navigation.navigate('Pairing', { initialStep: 'join' });
                    }}
                    style={[styles.secondarySheetBtn, { backgroundColor: colors.surfaceVariant }]}
                  >
                    <Ionicons name="key-outline" size={18} color={colors.primary} />
                    <Text style={[styles.secondarySheetBtnText, { color: colors.text }]}>
                      Join Code
                    </Text>
                  </Pressable>
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Bottom Sheet: Universal Search */}
      <Modal
        visible={searchSheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSearchSheetVisible(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setSearchSheetVisible(false)}
          />
          <View
            style={[
              styles.sheetCard,
              { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 20) },
            ]}
          >
            <View style={styles.sheetHandle} />
            <Text style={[styles.sheetTitle, { color: colors.text }]}>
              Search {activeSpaceLabel}
            </Text>

            <ScrollView style={{ maxHeight: 260, marginTop: 8 }} showsVerticalScrollIndicator={false}>
              {!searchQuery.trim() ? (
                <Text style={[styles.searchHint, { color: colors.textSecondary }]}>
                  Search across notes, reminders, memos, and photos.
                </Text>
              ) : (
                <>
                  {searchResults.notes.map((n) => (
                    <Pressable
                      key={n.id}
                      onPress={() => {
                        setSearchSheetVisible(false);
                        navigation.navigate('NoteDetail', { note: n });
                      }}
                      style={[styles.searchResultRow, { backgroundColor: colors.surfaceVariant }]}
                    >
                      <Ionicons name="document-text-outline" size={18} color={colors.slate} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.searchResultTitle, { color: colors.text }]} numberOfLines={1}>
                          {n.title}
                        </Text>
                        <Text style={[styles.searchResultSub, { color: colors.textSecondary }]} numberOfLines={1}>
                          Note • {n.category}
                        </Text>
                      </View>
                    </Pressable>
                  ))}

                  {searchResults.todos.map((t) => (
                    <Pressable
                      key={t.id}
                      onPress={() => {
                        setSearchSheetVisible(false);
                        navigation.navigate('ToDo');
                      }}
                      style={[styles.searchResultRow, { backgroundColor: colors.surfaceVariant }]}
                    >
                      <Ionicons name="checkmark-circle-outline" size={18} color={colors.sage} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.searchResultTitle, { color: colors.text }]} numberOfLines={1}>
                          {t.title}
                        </Text>
                        <Text style={[styles.searchResultSub, { color: colors.textSecondary }]} numberOfLines={1}>
                          Reminder • {t.priority}
                        </Text>
                      </View>
                    </Pressable>
                  ))}

                  {searchResults.memos.map((m) => (
                    <Pressable
                      key={m.id}
                      onPress={() => {
                        setSearchSheetVisible(false);
                        navigation.navigate('Memos');
                      }}
                      style={[styles.searchResultRow, { backgroundColor: colors.surfaceVariant }]}
                    >
                      <Ionicons name="chatbubble-outline" size={18} color={colors.amber} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.searchResultTitle, { color: colors.text }]} numberOfLines={1}>
                          {m.content}
                        </Text>
                        <Text style={[styles.searchResultSub, { color: colors.textSecondary }]}>
                          Memo
                        </Text>
                      </View>
                    </Pressable>
                  ))}

                  {searchResults.uploads.map((u) => (
                    <Pressable
                      key={u.id}
                      onPress={() => {
                        setSearchSheetVisible(false);
                        navigation.navigate('UploadDetail', { upload: u });
                      }}
                      style={[styles.searchResultRow, { backgroundColor: colors.surfaceVariant }]}
                    >
                      <Ionicons name="image-outline" size={18} color={colors.primary} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.searchResultTitle, { color: colors.text }]} numberOfLines={1}>
                          {u.title}
                        </Text>
                        <Text style={[styles.searchResultSub, { color: colors.textSecondary }]}>
                          Photo • {u.category}
                        </Text>
                      </View>
                    </Pressable>
                  ))}

                  {searchResults.notes.length === 0 &&
                    searchResults.todos.length === 0 &&
                    searchResults.memos.length === 0 &&
                    searchResults.uploads.length === 0 && (
                      <Text style={[styles.searchHint, { color: colors.textSecondary }]}>
                        No matching items found.
                      </Text>
                    )}
                </>
              )}
            </ScrollView>

            <View style={[styles.bottomSearchInputBox, { backgroundColor: colors.surfaceVariant }]}>
              <Feather name="search" size={17} color={colors.textSecondary} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search this space..."
                placeholderTextColor={colors.textSecondary}
                style={[styles.bottomSearchInput, { color: colors.text }]}
                autoFocus
              />
              {searchQuery ? (
                <Pressable onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>
      </Modal>

      {/* Bottom Sheet: Quick Create */}
      <Modal
        visible={quickAddVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setQuickAddVisible(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setQuickAddVisible(false)}
          />
          <View
            style={[
              styles.sheetCard,
              { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 20) },
            ]}
          >
            <View style={styles.sheetHandle} />
            <Text style={[styles.sheetTitle, { color: colors.text }]}>
              Add to {activeSpaceLabel}
            </Text>
            <View style={styles.quickGrid}>
              <Pressable
                onPress={() => {
                  setQuickAddVisible(false);
                  navigation.navigate('NoteDetail', {});
                }}
                style={[styles.quickTile, { backgroundColor: colors.surfaceVariant }]}
              >
                <Ionicons name="document-text-outline" size={22} color={colors.slate} />
                <Text style={[styles.quickTileLabel, { color: colors.text }]}>New Note</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setQuickAddVisible(false);
                  navigation.navigate('ToDo', { openAdd: Date.now() });
                }}
                style={[styles.quickTile, { backgroundColor: colors.surfaceVariant }]}
              >
                <Ionicons name="alarm-outline" size={22} color={colors.sage} />
                <Text style={[styles.quickTileLabel, { color: colors.text }]}>Reminder</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setQuickAddVisible(false);
                  navigation.navigate('Memos', { focusInput: Date.now() });
                }}
                style={[styles.quickTile, { backgroundColor: colors.surfaceVariant }]}
              >
                <Ionicons name="chatbubbles-outline" size={22} color={colors.amber} />
                <Text style={[styles.quickTileLabel, { color: colors.text }]}>Quick Memo</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setQuickAddVisible(false);
                  navigation.navigate('Gallery', { openAdd: Date.now() });
                }}
                style={[styles.quickTile, { backgroundColor: colors.surfaceVariant }]}
              >
                <Ionicons name="images-outline" size={22} color={colors.primary} />
                <Text style={[styles.quickTileLabel, { color: colors.text }]}>Share Photo</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setQuickAddVisible(false);
                  navigation.navigate('Shopping');
                }}
                style={[styles.quickTile, { backgroundColor: colors.surfaceVariant }]}
              >
                <Ionicons name="cart-outline" size={22} color={colors.primary} />
                <Text style={[styles.quickTileLabel, { color: colors.text }]}>Shop List</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setQuickAddVisible(false);
                  navigation.navigate('Settings');
                }}
                style={[styles.quickTile, { backgroundColor: colors.surfaceVariant }]}
              >
                <Ionicons name="settings-outline" size={22} color={colors.textSecondary} />
                <Text style={[styles.quickTileLabel, { color: colors.text }]}>Settings</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  dockWrapper: {
    position: 'absolute',
    left: 14,
    right: 14,
    gap: 8,
  },
  utilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addressGlass: {
    flex: 1,
  },
  addressInner: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    paddingHorizontal: 6,
  },
  spaceSegment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 7,
    height: '100%',
  },
  spacePillText: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  hairlineDivider: { width: 1, height: 20 },
  searchSegment: {
    width: 40,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addGlass: {
    width: 44,
    height: 44,
  },
  addInner: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabBarInner: {
    flexDirection: 'row',
    paddingVertical: 5,
    paddingHorizontal: 5,
    alignItems: 'center',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerTab: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 22,
    width: '100%',
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 18, 16, 0.42)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(120, 113, 108, 0.35)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sheetHeaderTools: { flexDirection: 'row', gap: 8 },
  toolCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetTitle: { fontSize: 20, fontWeight: '800' },
  sheetSub: { fontSize: 13, marginTop: 2 },
  spaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 18,
    marginBottom: 8,
    gap: 12,
  },
  spaceIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  spaceRowName: { fontSize: 15, fontWeight: '700' },
  spaceRowMeta: { fontSize: 12, marginTop: 2 },
  sheetActions: { flexDirection: 'row', gap: 10, marginTop: 10 },
  primarySheetBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    gap: 8,
  },
  primarySheetBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  secondarySheetBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    gap: 6,
  },
  secondarySheetBtnText: { fontSize: 14, fontWeight: '700' },
  searchHint: { fontSize: 13, paddingVertical: 18, textAlign: 'center' },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    marginBottom: 8,
    gap: 10,
  },
  searchResultTitle: { fontSize: 14, fontWeight: '700' },
  searchResultSub: { fontSize: 12, marginTop: 1 },
  bottomSearchInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 46,
    marginTop: 10,
    gap: 8,
  },
  bottomSearchInput: { flex: 1, fontSize: 15 },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  quickTile: {
    width: '31%',
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  quickTileLabel: { fontSize: 12, fontWeight: '700' },
});
