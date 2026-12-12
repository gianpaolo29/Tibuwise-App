import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';

const NB = 'Nunito-ExtraBold';
const NS = 'Nunito-SemiBold';
const NR = 'Nunito-Regular';

type Props = {
  visible: boolean;
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  icon?: keyof typeof Feather.glyphMap;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmSheet({
  visible, title, message, confirmText = 'Confirm', cancelText = 'Cancel',
  danger = false, icon, onConfirm, onCancel,
}: Props) {
  const accentColor = danger ? '#EF4444' : '#208AEF';
  const accentBg = danger ? '#FEF2F2' : '#EFF6FF';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <View style={s.overlay}>
        <Pressable style={s.overlayTouch} onPress={onCancel} />
        <View style={s.sheet}>
          <View style={s.handle} />

          {icon ? (
            <View style={[s.iconWrap, { backgroundColor: accentBg }]}>
              <Feather name={icon} size={22} color={accentColor} />
            </View>
          ) : null}

          <Text style={s.title}>{title}</Text>
          {message ? <Text style={s.message}>{message}</Text> : null}

          <View style={s.btnRow}>
            <Pressable style={s.btnCancel} onPress={onCancel}>
              <Text style={s.btnCancelTxt}>{cancelText}</Text>
            </Pressable>
            <Pressable style={[s.btnConfirm, { backgroundColor: accentColor }]} onPress={onConfirm}>
              <Text style={s.btnConfirmTxt}>{confirmText}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Imperative API
let _resolve: ((v: boolean) => void) | null = null;
let _setState: ((s: { visible: boolean; title: string; message?: string; confirmText?: string; cancelText?: string; danger?: boolean; icon?: keyof typeof Feather.glyphMap }) => void) | null = null;

export function registerConfirmSheet(setter: typeof _setState) {
  _setState = setter;
}

export function showConfirm(opts: {
  title: string; message?: string; confirmText?: string; cancelText?: string;
  danger?: boolean; icon?: keyof typeof Feather.glyphMap;
}): Promise<boolean> {
  return new Promise((resolve) => {
    _resolve = resolve;
    _setState?.({ visible: true, ...opts });
  });
}

export function resolveConfirm(value: boolean) {
  _resolve?.(value);
  _resolve = null;
  _setState?.({ visible: false, title: '', message: '' });
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  overlayTouch: { flex: 1 },
  sheet: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 24, paddingBottom: 36, paddingTop: 12,
    alignItems: 'center',
  },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#D1D5DB', marginBottom: 20 },
  iconWrap: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  title: { fontSize: 17, fontFamily: NB, color: '#1F2937', textAlign: 'center' },
  message: { fontSize: 13, fontFamily: NR, color: '#6B7280', textAlign: 'center', lineHeight: 19, marginTop: 6, paddingHorizontal: 8 },
  btnRow: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 20 },
  btnCancel: { flex: 1, paddingVertical: 13, borderRadius: 14, alignItems: 'center', backgroundColor: '#F3F4F6' },
  btnCancelTxt: { fontSize: 14, fontFamily: NS, color: '#374151' },
  btnConfirm: { flex: 1, paddingVertical: 13, borderRadius: 14, alignItems: 'center' },
  btnConfirmTxt: { fontSize: 14, fontFamily: NS, color: '#FFF' },
});
