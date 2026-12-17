import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../theme/tokens';
import { useReducedMotion } from './motion';

type Toast = { id: number; message: string; actionLabel?: string; onAction?: () => void; tone?: 'default' | 'error' };
const ToastContext = createContext<(toast: Omit<Toast, 'id'>) => void>(() => {});
export const useToast = () => useContext(ToastContext);
// A screen can place one floating action (the + Add task button) over the tab content, outside its scroll view.
const FloatingContext = createContext<(node: ReactNode) => void>(() => {});
export const useSetFloatingAction = () => useContext(FloatingContext);

// One toast at a time, above the bottom navigation. Announced politely to screen readers.
export function ToastProvider({ children }: PropsWithChildren) {
 const [toast, setToast] = useState<Toast | null>(null); const [floating, setFloating] = useState<ReactNode>(null);
 const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
 const counter = useRef(0);
 const reduced = useReducedMotion();
 const [rise] = useState(() => new Animated.Value(0));
 const { width } = useWindowDimensions(); const { bottom } = useSafeAreaInsets();
 const hide = useCallback(() => { if (timer.current) clearTimeout(timer.current); setToast(null); }, []);
 const show = useCallback((next: Omit<Toast, 'id'>) => {
  if (timer.current) clearTimeout(timer.current);
  setToast({ ...next, id: ++counter.current });
  timer.current = setTimeout(() => setToast(null), next.actionLabel ? 6000 : 3500);
 }, []);
 useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
 useEffect(() => {
  if (!toast) return;
  rise.setValue(reduced ? 1 : 0);
  if (!reduced) Animated.timing(rise, { toValue: 1, duration: 180, useNativeDriver: false }).start();
 }, [toast, reduced, rise]);
 const wide = width >= 1000;
 const navSpace = wide ? 0 : 84 + Math.max(8, bottom);
 return <ToastContext.Provider value={show}><FloatingContext.Provider value={setFloating}>
  {children}
  {floating ? <View pointerEvents="box-none" style={[t.floating, { bottom: navSpace + (wide ? 32 : 16), right: wide ? 32 : 20 }]}>{floating}</View> : null}
  <View pointerEvents="box-none" style={[t.host, { bottom: navSpace + (floating ? (wide ? 100 : 80) : 16) }, wide && { left: 248 }]} accessibilityLiveRegion="polite">
   {toast ? <Animated.View key={toast.id} style={[t.toast, toast.tone === 'error' && { backgroundColor: colors.error }, { opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}>
    <Text style={t.text}>{toast.message}</Text>
    {toast.actionLabel ? <Pressable accessibilityRole="button" onPress={() => { const action = toast.onAction; hide(); action?.(); }} style={({ pressed }) => [t.action, pressed && { opacity: 0.6 }]}>
     <Text style={t.actionText}>{toast.actionLabel}</Text></Pressable> : null}
   </Animated.View> : null}
  </View>
 </FloatingContext.Provider></ToastContext.Provider>;
}
const t = StyleSheet.create({
 floating: { position: 'absolute' },
 host: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
 toast: { width: '100%', maxWidth: 520, minHeight: 52, borderRadius: 12, backgroundColor: colors.text, paddingLeft: 16, paddingRight: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
 text: { flex: 1, color: '#FFFFFF', fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, paddingVertical: 10 },
 action: { minHeight: 44, minWidth: 64, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
 actionText: { color: colors.marigold, fontFamily: fonts.semibold, fontSize: 14 },
});
