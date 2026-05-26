import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

export function CustomTabBar({ state, descriptors, navigation }: any) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[
      styles.container, 
      { 
        backgroundColor: colors.surface,
        bottom: insets.bottom > 0 ? insets.bottom : 20,
        borderColor: colors.border,
      }
    ]}>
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

        const onLongPress = () => {
          navigation.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        let iconName: any = 'home';
        if (route.name === 'Home') iconName = isFocused ? 'home' : 'home-outline';
        else if (route.name === 'Journal') iconName = isFocused ? 'journal' : 'journal-outline';
        else if (route.name === 'ToDo') iconName = isFocused ? 'checkbox' : 'checkbox-outline';
        else if (route.name === 'Shop') iconName = isFocused ? 'cart' : 'cart-outline';
        else if (route.name === 'Settings') iconName = isFocused ? 'person' : 'person-outline';

        return (
          <TouchableOpacity
            key={index}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            testID={options.tabBarTestID}
            onPress={onPress}
            onLongPress={onLongPress}
            style={styles.tabItem}
          >
            <View style={[
              styles.innerTab,
              isFocused && { 
                backgroundColor: colors.primary + '20', // 20% opacity primary
                paddingHorizontal: 16,
              }
            ]}>
              <Ionicons 
                name={iconName} 
                size={22} 
                color={isFocused ? colors.primary : colors.textSecondary} 
              />
              {isFocused && (
                <Text style={[styles.label, { color: colors.primary }]} numberOfLines={1}>
                  {label}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        );

      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    position: 'absolute',
    alignSelf: 'center',
    borderRadius: 40,
    paddingVertical: 8,
    paddingHorizontal: 12,
    width: '90%',
    backgroundColor: 'rgba(20, 20, 30, 0.8)', // Dark glass
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 25,
    justifyContent: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 8,
  },
});

