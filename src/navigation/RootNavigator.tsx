import React, { useState, useEffect } from 'react';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, Platform, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { useAuthStore } from '../stores/authStore';
import { SplashScreen } from '../screens/SplashScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { YourSpacesScreen } from '../screens/YourSpacesScreen';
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

import { Ionicons } from '@expo/vector-icons';

import { CustomTabBar } from '../components/CustomTabBar';

function MainTabs() {
  const { colors, theme } = useTheme();
  
  return (
    <Tab.Navigator
      tabBar={props => <CustomTabBar {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: colors.background, elevation: 0, shadowOpacity: 0 },
        headerTintColor: colors.text,
      }}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeScreen} 
        options={{ headerShown: false }} 
      />
      <Tab.Screen 
        name="Journal" 
        component={JournalStack} 
        options={{ headerShown: false }} 
      />
      <Tab.Screen 
        name="ToDo" 
        component={ToDoScreen} 
        options={{ tabBarLabel: 'Tasks' }} 
      />
      <Tab.Screen 
        name="Shop" 
        component={ShoppingStack} 
        options={{ headerShown: false, tabBarLabel: 'Shop' }} 
      />
      <Tab.Screen 
        name="Settings" 
        component={SettingsStack} 
        options={{ headerShown: false, tabBarLabel: 'More' }} 
      />
    </Tab.Navigator>
  );
}

import { JournalHomeScreen } from '../screens/JournalHomeScreen';

function SettingsStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="SettingsHome" component={SettingsScreen} options={{ title: 'More' }} />
    </Stack.Navigator>
  );
}

function JournalStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="JournalHome" component={JournalHomeScreen} />
      <Stack.Screen name="NotesList" component={NotesScreen} options={{ headerShown: true, title: 'Long Notes' }} />
      <Stack.Screen name="NoteDetail" component={NoteDetailScreen} options={{ headerShown: true, title: 'Note' }} />
      <Stack.Screen name="MemosList" component={MemosScreen} options={{ headerShown: true, title: 'Quick Memos' }} />
      <Stack.Screen name="Gallery" component={GalleryStack} options={{ headerShown: false }} />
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
        {!loggedIn ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          <>
            {!activeSpaceId ? (
              <>
                <Stack.Screen name="YourSpaces" component={YourSpacesScreen} />
                <Stack.Screen name="Main" component={MainStack} />
              </>
            ) : (
              <>
                <Stack.Screen name="Main" component={MainStack} />
                <Stack.Screen name="YourSpaces" component={YourSpacesScreen} />
              </>
            )}
            <Stack.Screen name="Pairing" component={CouplePairingScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
