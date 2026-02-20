import React, { useState, useEffect } from 'react';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { useAuthStore } from '../stores/authStore';
import { SplashScreen } from '../screens/SplashScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { CouplePairingScreen } from '../screens/CouplePairingScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { NotesScreen } from '../screens/NotesScreen';
import { NoteDetailScreen } from '../screens/NoteDetailScreen';
import { ToDoScreen } from '../screens/ToDoScreen';
import { MemosScreen } from '../screens/MemosScreen';
import { ShoppingScreen } from '../screens/ShoppingScreen';
import { GalleryScreen } from '../screens/GalleryScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { WishlistDetailScreen } from '../screens/WishlistDetailScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: { backgroundColor: colors.surface },
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarIcon: () => <Text>🏠</Text> }} />
      <Tab.Screen name="Notes" component={NotesStack} options={{ tabBarIcon: () => <Text>📝</Text>, headerShown: false }} />
      <Tab.Screen name="ToDo" component={ToDoScreen} options={{ tabBarIcon: () => <Text>✅</Text> }} />
      <Tab.Screen name="Memos" component={MemosScreen} options={{ tabBarIcon: () => <Text>💭</Text> }} />
      <Tab.Screen name="Shopping" component={ShoppingStack} options={{ tabBarIcon: () => <Text>🛍️</Text>, headerShown: false }} />
      <Tab.Screen name="Gallery" component={GalleryStack} options={{ tabBarIcon: () => <Text>📷</Text>, headerShown: false }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ tabBarIcon: () => <Text>⚙️</Text> }} />
    </Tab.Navigator>
  );
}

function NotesStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="NotesList" component={NotesScreen} options={{ title: 'Our Notes' }} />
      <Stack.Screen name="NoteDetail" component={NoteDetailScreen} options={{ title: 'Note' }} />
    </Stack.Navigator>
  );
}

function ShoppingStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="ShoppingList" component={ShoppingScreen} options={{ title: 'Shopping & Wishlist' }} />
      <Stack.Screen name="WishlistDetail" component={WishlistDetailScreen} />
    </Stack.Navigator>
  );
}

function GalleryStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="GalleryList" component={GalleryScreen} options={{ title: 'Our Memories' }} />
      <Stack.Screen name="UploadDetail" component={PlaceholderScreen} options={{ title: 'Photo' }} />
    </Stack.Navigator>
  );
}

function PlaceholderScreen({ route }: any) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
      <Text style={{ color: colors.text }}>Detail view - extend as needed</Text>
    </View>
  );
}

function MainStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={MainTabs} />
    </Stack.Navigator>
  );
}

export function RootNavigator() {
  const { colors, theme } = useTheme();
  const [splashDone, setSplashDone] = useState(false);
  const { user, activeSpaceId, isLoaded } = useAuthStore();
  const loggedIn = !!user;

  const onSplashReady = () => {
    setSplashDone(true);
  };

  if (!splashDone) {
    return (
      <NavigationContainer>
        <SplashScreen onReady={onSplashReady} />
      </NavigationContainer>
    );
  }

  return (
    <NavigationContainer
      theme={{
        ...DefaultTheme,
        dark: theme === 'dark',
        colors: {
          ...DefaultTheme.colors,
          primary: colors.primary,
          background: colors.background,
          card: colors.surface,
          text: colors.text,
          border: colors.border,
          notification: colors.primary,
        },
      }}
    >
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!loggedIn && <Stack.Screen name="Login" component={LoginScreen} />}
        {loggedIn && (
          <>
            <Stack.Screen name="Main" component={MainStack} />
            <Stack.Screen name="Pairing" component={CouplePairingScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
