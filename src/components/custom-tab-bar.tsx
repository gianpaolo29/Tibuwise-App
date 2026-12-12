import { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';

const BLUE = '#208AEF';
const BLUE_SOFT = '#93C5FD';
export const BOTTOM_BAR_HEIGHT = 70;
const BAR_H = BOTTOM_BAR_HEIGHT;
const CORNER = 28;
const FAB = 62;
const NOTCH_R = 44;
const NOTCH_D = 36;

function barPath(w: number) {
  const cx = w / 2;
  return [
    `M 0 ${CORNER}`,
    `Q 0 0 ${CORNER} 0`,
    `H ${cx - NOTCH_R - 12}`,
    `C ${cx - NOTCH_R + 10} 0, ${cx - NOTCH_R + 6} ${NOTCH_D}, ${cx} ${NOTCH_D}`,
    `C ${cx + NOTCH_R - 6} ${NOTCH_D}, ${cx + NOTCH_R - 10} 0, ${cx + NOTCH_R + 12} 0`,
    `H ${w - CORNER}`,
    `Q ${w} 0 ${w} ${CORNER}`,
    `V ${BAR_H + 200}`,
    `H 0 Z`,
  ].join(' ');
}

type TabBarProps = {
  state: { index: number; routes: { name: string; key: string }[] };
  navigateToTab: (routeKey: string) => void;
};

function TabButton({
  active,
  onPress,
  render,
}: {
  active: boolean;
  onPress: () => void;
  render: (color: string) => React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      style={({ pressed }) => [styles.tab, { transform: [{ scale: pressed ? 0.95 : 1 }] }]}>
      <View style={[styles.topIndicator, { opacity: active ? 1 : 0 }]} />
      {render(active ? BLUE : BLUE_SOFT)}
    </Pressable>
  );
}

export function CustomTabBar({ state, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const totalH = BAR_H + insets.bottom;

  return (
    <View
      style={[styles.wrap, { height: totalH + FAB / 2 }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      pointerEvents="box-none">
      {/* Shadow + curved bar */}
      {width > 0 && (
        <View style={[styles.barShadow, { height: totalH }]}>
          <Svg width={width} height={totalH} viewBox={`0 0 ${width} ${totalH}`}>
            <Path d={barPath(width)} fill="#FFFFFF" stroke="#E2E8F0" strokeWidth={1} />
          </Svg>
        </View>
      )}

      {/* Tab icons */}
      <View style={[styles.row, { height: BAR_H, bottom: insets.bottom }]}>
        <TabButton
          active={state.index === 0}
          onPress={() => navigateToTab(state.routes[0].key)}
          render={(color) => (
            <Text style={{ fontSize: 24, fontWeight: '700', color }}>₱</Text>
          )}
        />
        <View style={{ width: FAB + 40 }} />
        <TabButton
          active={state.index === 1}
          onPress={() => navigateToTab(state.routes[1].key)}
          render={(color) => <Feather name="user" size={26} color={color} />}
        />
      </View>

      {/* Floating + button */}
      <Pressable
        onPress={() => router.push('/action')}
        hitSlop={10}
        style={({ pressed }) => [
          styles.fab,
          { bottom: totalH - FAB / 2 + 2, transform: [{ scale: pressed ? 0.95 : 1 }] },
        ]}>
        <Ionicons name="add" size={30} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  barShadow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOpacity: 0.18,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: -6 },
      },
      android: { elevation: 8 },
    }),
  },
  row: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  topIndicator: {
    position: 'absolute',
    top: 0,
    width: 32,
    height: 3,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    backgroundColor: BLUE,
  },
  fab: {
    position: 'absolute',
    alignSelf: 'center',
    width: FAB,
    height: FAB,
    borderRadius: FAB / 2,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: BLUE,
        shadowOpacity: 0.35,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
      },
      android: { elevation: 8 },
    }),
  },
});
