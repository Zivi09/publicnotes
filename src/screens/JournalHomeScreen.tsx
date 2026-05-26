import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions, Animated as RNAnimated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

export function JournalHomeScreen({ navigation }: any) {
  const { colors } = useTheme();

  const sections = [
    {
      id: 'notes',
      title: 'Long Notes',
      subtitle: 'Write down your thoughts and stories',
      icon: 'document-text',
      color: '#FF006E',
      screen: 'NotesList',
    },
    {
      id: 'memos',
      title: 'Quick Memos',
      subtitle: 'Fast voice or text snippets',
      icon: 'chatbubbles',
      color: '#3A86FF',
      screen: 'MemosList',
    },
    {
      id: 'gallery',
      title: 'Memories',
      subtitle: 'Photos and captures of your time',
      icon: 'images',
      color: '#8338EC',
      screen: 'Gallery',
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Background Decorative Blurs for Glass Effect */}
      <View style={[styles.blurCircle, { backgroundColor: '#FF006E30', top: -50, right: -50 }]} />
      <View style={[styles.blurCircle2, { backgroundColor: '#8338EC20', bottom: 100, left: -100 }]} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInUp.duration(600)} style={styles.header}>
          <Text style={[styles.greeting, { color: colors.textSecondary }]}>TogetherSpace Journal</Text>
          <Text style={[styles.title, { color: colors.text }]}>Memories & Thoughts</Text>
        </Animated.View>

        <View style={styles.grid}>
          {sections.map((item, index) => (
            <GlassCard 
              key={item.id} 
              item={item} 
              index={index} 
              onPress={() => navigation.navigate(item.screen)}
              colors={colors}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function GlassCard({ item, index, onPress, colors }: any) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.96);
    opacity.value = withTiming(0.8, { duration: 100 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
    opacity.value = withTiming(1, { duration: 100 });
  };

  return (
    <Animated.View 
      entering={FadeInUp.delay(200 + index * 100).duration(800)}
      style={animatedStyle}
    >
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        style={styles.cardWrapper}
      >
        <LinearGradient
          colors={['rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.03)']}
          style={[styles.card, { borderColor: 'rgba(255, 255, 255, 0.15)' }]}
        >
          <View style={styles.cardContent}>
            <View style={[styles.iconContainer, { backgroundColor: item.color + '30' }]}>
              <Ionicons name={item.icon as any} size={26} color={item.color} />
            </View>
            <View style={styles.textContainer}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>{item.title}</Text>
              <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>{item.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="rgba(255, 255, 255, 0.3)" />
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  blurCircle: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    opacity: 0.6,
  },
  blurCircle2: {
    position: 'absolute',
    width: 350,
    height: 350,
    borderRadius: 175,
    opacity: 0.4,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 80,
    paddingBottom: 32,
  },
  greeting: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  grid: {
    paddingHorizontal: 20,
  },
  cardWrapper: {
    marginBottom: 16,
  },
  card: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 54,
    height: 54,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  textContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 13,
    opacity: 0.7,
  },
});
