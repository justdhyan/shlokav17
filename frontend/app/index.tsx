import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  ImageBackground,
  Animated,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Emotion {
  _id: string;
  name_english: string;
  name_sanskrit: string;
  description: string;
  icon: string;
}

// Icon mapping for emotions - using Expo vector icons
const getEmotionIcon = (emotionId: string) => {
  const iconMap: Record<string, { library: 'Ionicons' | 'MaterialCommunityIcons'; name: string; color: string }> = {
    fear: { library: 'Ionicons', name: 'thunderstorm', color: '#FFB800' },
    anger: { library: 'Ionicons', name: 'flame', color: '#FF6347' },
    grief: { library: 'Ionicons', name: 'water', color: '#4A90E2' },
    confusion: { library: 'MaterialCommunityIcons', name: 'head-question', color: '#9B59B6' },
    detachment: { library: 'Ionicons', name: 'leaf', color: '#7CB342' },
    joy: { library: 'Ionicons', name: 'flower', color: '#FF69B4' },
    doubt: { library: 'MaterialCommunityIcons', name: 'help-circle', color: '#95A5A6' },
    pride: { library: 'Ionicons', name: 'trophy', color: '#FFD700' },
    desire: { library: 'Ionicons', name: 'heart', color: '#E91E63' },
    envy: { library: 'Ionicons', name: 'eye', color: '#607D8B' },
    despair: { library: 'Ionicons', name: 'moon', color: '#5D4E6D' },
  };
  
  return iconMap[emotionId] || { library: 'Ionicons', name: 'help-circle', color: '#95A5A6' };
};

// Simplified Grid Card Component
const GridEmotionCard = ({ emotion, onPress }: { emotion: Emotion; onPress: () => void }) => {
  const [scaleAnim] = useState(new Animated.Value(1));
  const iconConfig = getEmotionIcon(emotion._id);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  const IconComponent = iconConfig.library === 'Ionicons' ? Ionicons : MaterialCommunityIcons;

  return (
    <Animated.View style={[styles.gridCard, { transform: [{ scale: scaleAnim }] }]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={styles.gridCardPressable}
      >
        <View style={styles.gridCardContent}>
          <View style={styles.iconCircle}>
            <IconComponent name={iconConfig.name as any} size={36} color={iconConfig.color} />
          </View>
          <Text style={styles.cardLabel}>{emotion.name_english}</Text>
          <Text style={styles.cardSanskrit}>{emotion.name_sanskrit}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
};

// Animated Button Component
const AnimatedButton = ({ onPress, iconName, iconLibrary = 'Ionicons', text, style }: { 
  onPress: () => void; 
  iconName: string;
  iconLibrary?: 'Ionicons' | 'MaterialCommunityIcons';
  text: string; 
  style: any 
}) => {
  const [scaleAnim] = useState(new Animated.Value(1));

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.92,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  const IconComponent = iconLibrary === 'Ionicons' ? Ionicons : MaterialCommunityIcons;

  return (
    <Animated.View style={{ flex: 1, transform: [{ scale: scaleAnim }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[styles.actionButton, style]}
      >
        <IconComponent name={iconName as any} size={32} color="#FFFFFF" />
        <Text style={styles.buttonText}>{text}</Text>
      </Pressable>
    </Animated.View>
  );
};

 

export default function HomeScreen() {
  const [emotions, setEmotions] = useState<Emotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchEmotions();
  }, []);

  const fetchEmotions = async () => {
    try {
      setError(null);
      
      // Check if backend URL is configured
      if (!EXPO_PUBLIC_BACKEND_URL) {
        console.error('EXPO_PUBLIC_BACKEND_URL is not defined');
        setError('Configuration error. Please check your setup.');
        setLoading(false);
        return;
      }

      // Try to get from cache first for instant display
      const cached = await AsyncStorage.getItem('emotions');
      if (cached) {
        setEmotions(JSON.parse(cached));
        // Don't stop loading yet - we still want to fetch fresh data
      }

      // Fetch from API
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/emotions`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (!data || data.length === 0) {
        throw new Error('No emotions data available');
      }
      
      setEmotions(data);
      // Cache the data
      await AsyncStorage.setItem('emotions', JSON.stringify(data));
      setLoading(false);
      setError(null);
    } catch (error) {
      console.error('Error fetching emotions:', error);
      setError('Unable to load emotions. Please try again.');
      setLoading(false);
      
      // If we don't have cached data, this is a real problem
      if (emotions.length === 0) {
        setError('Unable to connect to server. Please check your internet connection and try again.');
      }
    }
  };

  const handleEmotionPress = (emotionId: string) => {
    router.push(`/moods?emotionId=${emotionId}`);
  };

  if (loading && emotions.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <ImageBackground
          source={{ uri: 'https://images.unsplash.com/photo-1707249935951-d92bf3a65b00?w=800' }}
          style={styles.loadingBackground}
          blurRadius={3}
        >
          <LinearGradient
            colors={['rgba(250, 247, 242, 0.9)', 'rgba(244, 228, 193, 0.95)']}
            style={styles.loadingGradient}
          >
            <ActivityIndicator size="large" color="#8B7355" />
            <Text style={styles.loadingText}>Loading wisdom...</Text>
            {error && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
                <Pressable onPress={fetchEmotions} style={styles.retryButton}>
                  <Text style={styles.retryButtonText}>Retry</Text>
                </Pressable>
              </View>
            )}
          </LinearGradient>
        </ImageBackground>
      </SafeAreaView>
    );
  }

  // Show empty state if no data available
  if (!loading && emotions.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <ImageBackground
          source={{ uri: 'https://images.unsplash.com/photo-1707249935951-d92bf3a65b00?w=800' }}
          style={styles.loadingBackground}
          blurRadius={3}
        >
          <LinearGradient
            colors={['rgba(250, 247, 242, 0.9)', 'rgba(244, 228, 193, 0.95)']}
            style={styles.loadingGradient}
          >
            <Text style={styles.emptyStateText}>😔</Text>
            <Text style={styles.emptyStateTitle}>No Content Available</Text>
            <Text style={styles.emptyStateMessage}>
              {error || 'Unable to load emotions. Please check your connection.'}
            </Text>
            <Pressable onPress={fetchEmotions} style={styles.retryButton}>
              <Text style={styles.retryButtonText}>Try Again</Text>
            </Pressable>
          </LinearGradient>
        </ImageBackground>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#F5F5F0', '#FAF7F2', '#FEFDFB']}
        style={styles.gradient}
      >
        <SafeAreaView style={styles.safeArea}>
          <ScrollView 
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Hero Section */}
            <View style={styles.heroSection}>
              <View style={styles.heroContent}>
                <Text style={styles.appName}>SHLOKA</Text>
                <Text style={styles.appNameSanskrit}>श्लोका</Text>
                <Text style={styles.tagline}>Wisdom from the Bhagavad Gita</Text>
              </View>
            </View>

            {/* Main Question */}
            <View style={styles.questionSection}>
              <View style={styles.questionCard}>
                <View style={styles.decorativeLine} />
                <Text style={styles.question}>What is troubling you today?</Text>
                <Text style={styles.subQuestion}>आज आपको क्या परेशान कर रहा है?</Text>
                <View style={styles.decorativeLine} />
              </View>
              <Text style={styles.instructionText}>
                Select an emotion to receive guidance from Lord Krishna
              </Text>
            </View>

            {/* 2-Column Grid of Emotions */}
            <View style={styles.gridContainer}>
              {emotions.map((emotion) => (
                <GridEmotionCard
                  key={emotion._id}
                  emotion={emotion}
                  onPress={() => handleEmotionPress(emotion._id)}
                />
              ))}
            </View>

            {/* Footer with Divine Quote */}
            <View style={styles.footer}>
              <View style={styles.quoteContainer}>
                <Text style={styles.quoteText}>
                  "योगस्थः कुरु कर्माणि"
                </Text>
                <Text style={styles.quoteTranslation}>
                  "Perform your duty with a steady mind" - Bhagavad Gita 2.48
                </Text>
              </View>
              
              <View style={styles.buttonRow}>
                <AnimatedButton
                  onPress={() => router.push('/chapters')}
                  iconName="book"
                  iconLibrary="Ionicons"
                  text="Chapter wise"
                  style={styles.chaptersButton}
                />
                <AnimatedButton
                  onPress={() => router.push('/bookmarks')}
                  iconName="star"
                  iconLibrary="Ionicons"
                  text="Saved Guidance"
                  style={styles.bookmarksButton}
                />
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  loadingBackground: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingGradient: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 18,
    color: '#8B7355',
    fontWeight: '500',
  },
  errorContainer: {
    marginTop: 24,
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
    marginHorizontal: 24,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#B33A3A',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 24,
  },
  retryButton: {
    backgroundColor: '#8B7355',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
    elevation: 3,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyStateText: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#5D4E37',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyStateMessage: {
    fontSize: 16,
    color: '#8B7355',
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 24,
    lineHeight: 24,
  },
  heroSection: {
    paddingTop: 32,
    paddingBottom: 16,
    alignItems: 'center',
  },
  heroContent: {
    alignItems: 'center',
  },
  appName: {
    fontSize: 44,
    fontWeight: 'bold',
    color: '#5D4E37',
    letterSpacing: 3,
  },
  appNameSanskrit: {
    fontSize: 24,
    color: '#8B7355',
    marginTop: 6,
  },
  tagline: {
    fontSize: 15,
    color: '#8B7355',
    marginTop: 10,
    fontStyle: 'italic',
  },
  questionSection: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    alignItems: 'center',
  },
  questionCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
  },
  decorativeLine: {
    width: 50,
    height: 3,
    backgroundColor: '#D4AF37',
    borderRadius: 2,
    marginVertical: 10,
  },
  question: {
    fontSize: 22,
    fontWeight: '700',
    color: '#5D4E37',
    textAlign: 'center',
    lineHeight: 30,
  },
  subQuestion: {
    fontSize: 17,
    color: '#8B7355',
    marginTop: 6,
    textAlign: 'center',
    fontWeight: '500',
  },
  instructionText: {
    fontSize: 14,
    color: '#8B7355',
    marginTop: 16,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  // 2-Column Grid Layout
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    justifyContent: 'space-between',
  },
  gridCard: {
    width: '48%',
    marginBottom: 16,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  gridCardPressable: {
    borderRadius: 16,
  },
  gridCardContent: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 150,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F4E4C1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardIcon: {
    fontSize: 36,
  },
  cardLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#5D4E37',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  cardSanskrit: {
    fontSize: 14,
    color: '#8B7355',
    textAlign: 'center',
    fontWeight: '500',
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 24,
    alignItems: 'center',
  },
  quoteContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#D4AF37',
    elevation: 2,
  },
  quoteText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#5D4E37',
    textAlign: 'center',
    marginBottom: 6,
  },
  quoteTranslation: {
    fontSize: 13,
    color: '#8B7355',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  actionButton: {
    flex: 1,
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 16,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    minHeight: 90,
  },
  chaptersButton: {
    backgroundColor: '#8B7355',
  },
  bookmarksButton: {
    backgroundColor: '#6B9BD1',
  },
  buttonIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
});
