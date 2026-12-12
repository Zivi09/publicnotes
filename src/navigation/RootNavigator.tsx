import React, { useState } from 'react';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from '../theme/ThemeContext';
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
import { UploadDetailScreen } from '../screens/UploadDetailScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { WishlistDetailScreen } from '../screens/WishlistDetailScreen';
import { CustomTabBar } from '../components/CustomTabBar';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: 'Home' }} />
      <Tab.Screen name="Notes" component={NotesScreen} options={{ tabBarLabel: 'Notes' }} />
      <Tab.Screen name="ToDo" component={ToDoScreen} options={{ tabBarLabel: 'Tasks' }} />
      <Tab.Screen name="Memos" component={MemosScreen} options={{ tabBarLabel: 'Memos' }} />
      <Tab.Screen name="Gallery" component={GalleryScreen} options={{ tabBarLabel: 'Gallery' }} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { colors, theme } = useTheme();
  const [splashDone, setSplashDone] = useState(false);

  if (!splashDone) {
    return (
      <NavigationContainer>
        <SplashScreen onReady={() => setSplashDone(true)} />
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
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
        }}
      >
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen
          name="NoteDetail"
          component={NoteDetailScreen}
          options={{ headerShown: true, title: 'Note' }}
        />
        <Stack.Screen
          name="UploadDetail"
          component={UploadDetailScreen}
          options={{ headerShown: true, title: 'Memory' }}
        />
        <Stack.Screen name="Shopping" component={ShoppingScreen} />
        <Stack.Screen
          name="WishlistDetail"
          component={WishlistDetailScreen}
          options={{ headerShown: true, title: 'Wishlist Item' }}
        />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="YourSpaces" component={YourSpacesScreen} />
        <Stack.Screen name="Pairing" component={CouplePairingScreen} />
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ presentation: 'modal' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
