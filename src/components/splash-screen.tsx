import { useEffect, useRef } from 'react';
import { StyleSheet, View, Animated as RNAnimated } from 'react-native';
import { Image } from 'expo-image';
import { ThemedText } from '@/components/themed-text';

const NB = 'Nunito-ExtraBold';
const NR = 'Nunito-Regular';

export default function SplashLoadingScreen() {
  const iconScale = useRef(new RNAnimated.Value(0.6)).current;
  const iconOpacity = useRef(new RNAnimated.Value(0)).current;
  const textOpacity = useRef(new RNAnimated.Value(0)).current;
  const dotOpacity = useRef(new RNAnimated.Value(0.3)).current;
  const progressWidth = useRef(new RNAnimated.Value(0)).current;

  useEffect(() => {
    // Icon bounce in
    RNAnimated.parallel([
      RNAnimated.spring(iconScale, {
        toValue: 1,
        friction: 4,
        tension: 60,
        useNativeDriver: true,
      }),
      RNAnimated.timing(iconOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Text fade in after icon
    RNAnimated.timing(textOpacity, {
      toValue: 1,
      duration: 500,
      delay: 400,
      useNativeDriver: true,
    }).start();

    // Pulsing dots
    const dotLoop = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(dotOpacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        RNAnimated.timing(dotOpacity, {
          toValue: 0.3,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );
    dotLoop.start();

    // Progress bar fills over 5 seconds
    const progressAnim = RNAnimated.timing(progressWidth, {
      toValue: 1,
      duration: 5000,
      useNativeDriver: false,
    });
    progressAnim.start();

    return () => {
      dotLoop.stop();
      progressAnim.stop();
    };
  }, []);

  return (
    <View style={s.container}>
      {/* Icon */}
      <RNAnimated.View style={{ transform: [{ scale: iconScale }], opacity: iconOpacity }}>
        <Image
          source={require('@/assets/images/tibuwise-icon.png')}
          style={s.icon}
          contentFit="contain"
        />
      </RNAnimated.View>

      {/* App name */}
      <RNAnimated.View style={{ opacity: textOpacity, marginTop: 24 }}>
        <ThemedText style={s.title}>Tibuwise</ThemedText>
        <ThemedText style={s.subtitle}>Smart saving starts here</ThemedText>
      </RNAnimated.View>

      {/* Loading section */}
      <View style={s.loadingSection}>
        {/* Progress bar */}
        <View style={s.progressTrack}>
          <RNAnimated.View
            style={[
              s.progressFill,
              {
                width: progressWidth.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              },
            ]}
          />
        </View>

        {/* Dots */}
        <RNAnimated.View style={[s.dotsRow, { opacity: dotOpacity }]}>
          <View style={s.dot} />
          <View style={s.dot} />
          <View style={s.dot} />
        </RNAnimated.View>

        <RNAnimated.View style={{ opacity: textOpacity }}>
          <ThemedText style={s.loadingText}>Getting things ready...</ThemedText>
        </RNAnimated.View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#208AEF',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  icon: {
    width: 140,
    height: 140,
    borderRadius: 32,
  },
  title: {
    fontSize: 32,
    fontFamily: NB,
    color: '#FFF',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    fontFamily: NR,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    marginTop: 4,
  },
  loadingSection: {
    position: 'absolute',
    bottom: 80,
    alignItems: 'center',
    width: '100%',
    gap: 16,
  },
  progressTrack: {
    width: 200,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: '#FFF',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFF',
  },
  loadingText: {
    fontSize: 13,
    fontFamily: NR,
    color: 'rgba(255,255,255,0.7)',
  },
});
