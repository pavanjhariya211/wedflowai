import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors, fonts } from '../theme/tokens';
import { useReducedMotion } from '../components/motion';

const R = 52, C = 2 * Math.PI * R;
// Days-to-go in the middle; the arc shows the share of visible tasks completed. Fills once on load.
export function CountdownRing({ days, progress, size = 108 }: { days: number; progress: number; size?: number }) {
 const reduced = useReducedMotion(); const target = Math.max(0, Math.min(1, progress));
 const [anim] = useState(() => new Animated.Value(0)); const [shown, setShown] = useState(0);
 useEffect(() => {
  if (reduced) return;
  const id = anim.addListener(({ value }) => setShown(value));
  Animated.timing(anim, { toValue: target, duration: 700, useNativeDriver: false }).start();
  return () => anim.removeListener(id);
 }, [anim, target, reduced]);
 const label = days > 0 ? 'days to go' : days === 0 ? 'today' : 'days since';
 return <View accessible accessibilityRole="image" accessibilityLabel={`${days > 0 ? `${days} days to go` : days === 0 ? 'Your wedding day' : 'Your celebration'}. ${Math.round(target * 100)} percent of visible tasks completed.`}
  style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
  <Svg width={size} height={size} viewBox="0 0 120 120" style={{ position: 'absolute' }}>
   <Circle cx={60} cy={60} r={R} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth={10} />
   <Circle cx={60} cy={60} r={R} fill="none" stroke={colors.marigold} strokeWidth={10} strokeLinecap="round"
    strokeDasharray={`${Math.max(0.01, (reduced ? target : shown) * C)} ${C}`} transform="rotate(-90 60 60)" />
  </Svg>
  <Text style={{ color: colors.onPrimary, fontFamily: fonts.semibold, fontSize: days > 999 ? 22 : 30, lineHeight: 34 }}>{Math.abs(days)}</Text>
  <Text style={{ color: colors.onPrimary, fontFamily: fonts.medium, fontSize: 11, lineHeight: 15 }}>{label}</Text>
 </View>;
}
