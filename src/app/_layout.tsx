import { useCallback, useEffect, useState } from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider, Stack, Redirect } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme, View, ActivityIndicator } from 'react-native';
import Toast from 'react-native-toast-message';

import { getAppToken } from '@/lib/storage';
import { onAuthChange } from '@/lib/auth-state';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [checked, setChecked] = useState(false);
  const [hasPaired, setHasPaired] = useState(false);

  const checkToken = useCallback(() => {
    getAppToken().then((token) => {
      setHasPaired(!!token);
      setChecked(true);
      SplashScreen.hideAsync();
    });
  }, []);

  useEffect(() => {
    checkToken();
    const unsub = onAuthChange(checkToken);
    return unsub;
  }, [checkToken]);

  if (!checked) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F0F2F9' }}>
        <ActivityIndicator size="large" color="#5046E5" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="action" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="history" />
        <Stack.Screen name="pair" options={{ gestureEnabled: false }} />
      </Stack>
      {checked && !hasPaired && <Redirect href="/pair" />}
      <Toast />
    </ThemeProvider>
  );
}
