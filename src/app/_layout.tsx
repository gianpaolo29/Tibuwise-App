import { useEffect, useState } from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider, Stack, Redirect, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';
import Toast from 'react-native-toast-message';

import { toastConfig } from '@/components/custom-toast';
import { ConfirmSheet, registerConfirmSheet, resolveConfirm } from '@/components/confirm-sheet';
import { FeedbackModal, registerFeedbackModal, dismissFeedback } from '@/components/feedback-modal';
import { getAppToken } from '@/lib/storage';
import { onAuthChange } from '@/lib/auth-state';
import SplashLoadingScreen from '@/components/splash-screen';

SplashScreen.preventAutoHideAsync();

const SPLASH_DURATION = 5_000;
const appStartTime = Date.now();

type ConfirmState = {
  visible: boolean;
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  icon?: React.ComponentProps<typeof import('@expo/vector-icons').Feather>['name'];
};

type FeedbackState = {
  visible: boolean;
  type: 'success' | 'error' | 'delete';
  title: string;
  message?: string;
  buttonText?: string;
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const segments = useSegments();
  const [hasPaired, setHasPaired] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmState>({ visible: false, title: '' });
  const [feedbackState, setFeedbackState] = useState<FeedbackState>({ visible: false, type: 'success', title: '' });

  useEffect(() => {
    registerConfirmSheet(setConfirmState as any);
    registerFeedbackModal(setFeedbackState as any);
  }, []);

  const [tokenChecked, setTokenChecked] = useState(false);
  const [timerDone, setTimerDone] = useState(false);

  // Fixed timer based on module-level start time — survives re-mounts
  useEffect(() => {
    const elapsed = Date.now() - appStartTime;
    const remaining = Math.max(0, SPLASH_DURATION - elapsed);
    if (remaining === 0) {
      setTimerDone(true);
      SplashScreen.hideAsync();
      return;
    }
    const id = setTimeout(() => {
      setTimerDone(true);
      SplashScreen.hideAsync();
    }, remaining);
    return () => clearTimeout(id);
  }, []);

  // Check auth token (fast, independent of timer)
  useEffect(() => {
    getAppToken()
      .then((token) => { setHasPaired(!!token); })
      .catch(() => { setHasPaired(false); })
      .finally(() => { setTokenChecked(true); });
    const unsub = onAuthChange(() => {
      getAppToken()
        .then((token) => { setHasPaired(!!token); })
        .catch(() => { setHasPaired(false); });
    });
    return unsub;
  }, []);

  const ready = tokenChecked && timerDone;

  if (!ready) {
    return <SplashLoadingScreen />;
  }

  const inPair = segments[0] === 'pair';

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="action" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="history" />
        <Stack.Screen name="pair" options={{ gestureEnabled: false }} />
      </Stack>
      {!hasPaired && !inPair && <Redirect href="/pair" />}
      {hasPaired && inPair && <Redirect href="/" />}
      <Toast config={toastConfig} topOffset={54} />
      <ConfirmSheet
        visible={confirmState.visible}
        title={confirmState.title}
        message={confirmState.message}
        confirmText={confirmState.confirmText}
        cancelText={confirmState.cancelText}
        danger={confirmState.danger}
        icon={confirmState.icon}
        onConfirm={() => resolveConfirm(true)}
        onCancel={() => resolveConfirm(false)}
      />
      <FeedbackModal
        visible={feedbackState.visible}
        type={feedbackState.type}
        title={feedbackState.title}
        message={feedbackState.message}
        buttonText={feedbackState.buttonText}
        onDismiss={dismissFeedback}
      />
    </ThemeProvider>
  );
}
