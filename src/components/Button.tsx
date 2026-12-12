import React from 'react';
import { Pressable, Text, StyleSheet, ViewStyle, TextStyle, StyleProp } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeContext';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  leftIcon?: React.ReactNode;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  style,
  textStyle,
  leftIcon,
}: ButtonProps) {
  const { colors } = useTheme();

  const getBg = (): ViewStyle => {
    if (variant === 'primary') return {};
    if (variant === 'secondary') return { backgroundColor: colors.primaryLight };
    if (variant === 'outline') {
      return { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.border };
    }
    return { backgroundColor: 'transparent' };
  };

  const getTextColor = (): string => {
    if (variant === 'primary') return colors.white;
    if (variant === 'outline') return colors.text;
    return colors.primary;
  };

  const content = (
    <>
      {leftIcon}
      <Text style={[styles.text, { color: getTextColor() }, textStyle]}>{title}</Text>
    </>
  );

  if (variant === 'primary' && !disabled) {
    return (
      <Pressable
        onPress={onPress}
        disabled={disabled}
        style={[styles.btn, { padding: 0, alignItems: 'stretch', justifyContent: 'center' }, style]}
      >
        <LinearGradient
          colors={[colors.primary, colors.primaryDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          {content}
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.btn,
        getBg(),
        { opacity: disabled ? 0.55 : 1 },
        style,
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderRadius: 16,
    overflow: 'hidden',
    minHeight: 50,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
  },
  gradient: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  text: {
    fontSize: 15,
    fontWeight: '700',
  },
});
