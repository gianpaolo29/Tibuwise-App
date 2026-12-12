import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import type { BaseToastProps } from 'react-native-toast-message';

const NB2 = 'Nunito-Bold';
const NS = 'Nunito-SemiBold';

const VARIANTS = {
  success: { bg: '#ECFDF5', border: '#D1FAE5', icon: 'check-circle' as const, iconColor: '#10B981' },
  error: { bg: '#FEF2F2', border: '#FECACA', icon: 'alert-circle' as const, iconColor: '#EF4444' },
  info: { bg: '#FFF7ED', border: '#FED7AA', icon: 'alert-triangle' as const, iconColor: '#F59E0B' },
};

function ToastBase({ type, text1, text2 }: BaseToastProps & { type: keyof typeof VARIANTS }) {
  const v = VARIANTS[type] ?? VARIANTS.info;
  return (
    <Animated.View entering={FadeInUp.duration(300).springify().damping(14)} exiting={FadeOutUp.duration(200)}>
      <View style={[s.wrap, { backgroundColor: v.bg, borderColor: v.border }]}>
        <View style={[s.iconWrap, { backgroundColor: v.iconColor + '18' }]}>
          <Feather name={v.icon} size={16} color={v.iconColor} />
        </View>
        <View style={s.textWrap}>
          {text1 ? <Animated.Text style={s.title} numberOfLines={1}>{text1}</Animated.Text> : null}
          {text2 ? <Animated.Text style={s.sub} numberOfLines={2}>{text2}</Animated.Text> : null}
        </View>
      </View>
    </Animated.View>
  );
}

export const toastConfig = {
  success: (props: BaseToastProps) => <ToastBase {...props} type="success" />,
  error: (props: BaseToastProps) => <ToastBase {...props} type="error" />,
  info: (props: BaseToastProps) => <ToastBase {...props} type="info" />,
};

const s = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    maxWidth: 400,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: { flex: 1, gap: 1 },
  title: { fontSize: 13, fontFamily: NB2, color: '#1F2937' },
  sub: { fontSize: 11, fontFamily: NS, color: '#6B7280', lineHeight: 15 },
});
