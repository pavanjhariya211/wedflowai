import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '../theme/tokens';
import { useReducedMotion } from '../components/motion';

// A 44px tap target around a 26px circle. Pops briefly when ticked (not under reduced motion).
export function CheckCircle({ done, label, onPress, disabled = false }: { done: boolean; label: string; onPress: () => void; disabled?: boolean }) {
 const reduced = useReducedMotion(); const [scale] = useState(() => new Animated.Value(1)); const first = useRef(true);
 useEffect(() => {
  if (first.current) { first.current = false; return; }
  if (reduced || !done) return;
  scale.setValue(0.7);
  Animated.spring(scale, { toValue: 1, friction: 4, tension: 180, useNativeDriver: false }).start();
 }, [done, reduced, scale]);
 return <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked: done, disabled }} disabled={disabled} onPress={onPress} hitSlop={4}
  style={({ pressed }) => [{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 }, pressed && { backgroundColor: colors.primarySoft }]}>
  <Animated.View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: colors.primary, backgroundColor: done ? colors.primary : 'transparent', alignItems: 'center', justifyContent: 'center', transform: [{ scale }] }}>
   {done ? <Ionicons name="checkmark" size={16} color={colors.onPrimary} /> : null}
  </Animated.View>
 </Pressable>;
}
