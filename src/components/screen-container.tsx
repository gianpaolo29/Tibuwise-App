import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/themed-view';
import { BOTTOM_BAR_HEIGHT } from '@/components/custom-tab-bar';

type Props = {
  children: React.ReactNode;
  scrollable?: boolean;
  style?: ViewStyle;
};

export function ScreenContainer({ children, scrollable = true, style }: Props) {
  const insets = useSafeAreaInsets();
  const bottomPadding = BOTTOM_BAR_HEIGHT + insets.bottom + 16;

  if (scrollable) {
    return (
      <ThemedView style={s.flex}>
        <SafeAreaView style={s.flex} edges={['top']}>
          <ScrollView
            contentContainerStyle={[s.scroll, { paddingBottom: bottomPadding }, style]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled">
            <View style={s.inner}>{children}</View>
          </ScrollView>
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={s.flex}>
      <SafeAreaView style={[s.flex, s.scroll, { paddingBottom: bottomPadding }, style]} edges={['top']}>
        <View style={s.inner}>{children}</View>
      </SafeAreaView>
    </ThemedView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { padding: 16 },
  inner: { gap: 12 },
});
