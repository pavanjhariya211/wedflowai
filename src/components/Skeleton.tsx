import { useEffect, useState } from 'react';
import { Animated, View, type DimensionValue } from 'react-native';
import { colors } from '../theme/tokens';
import { useReducedMotion } from './motion';

export function SkeletonBlock({ width = '100%', height = 14, radius = 8 }: { width?: DimensionValue; height?: number; radius?: number }) {
 const reduced = useReducedMotion();
 const [pulse] = useState(() => new Animated.Value(1));
 useEffect(() => {
  if (reduced) { pulse.setValue(1); return; }
  const loop = Animated.loop(Animated.sequence([
   Animated.timing(pulse, { toValue: 0.45, duration: 700, useNativeDriver: false }),
   Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: false }),
  ]));
  loop.start(); return () => loop.stop();
 }, [pulse, reduced]);
 return <Animated.View style={{ width, height, borderRadius: radius, backgroundColor: colors.border, opacity: pulse }} />;
}

function RowSkeleton() {
 return <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
  <SkeletonBlock width={26} height={26} radius={13} />
  <View style={{ flex: 1, gap: 8 }}><SkeletonBlock width="70%" height={15} /><SkeletonBlock width="45%" height={11} /></View>
 </View>;
}

export function TaskListSkeleton({ label = 'Loading your plan', rows = 5 }: { label?: string; rows?: number }) {
 return <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityState={{ busy: true }} style={{ gap: 10 }}>
  {Array.from({ length: rows }, (_, i) => <RowSkeleton key={i} />)}
 </View>;
}

export function DashboardSkeleton() {
 return <View accessibilityRole="progressbar" accessibilityLabel="Loading your plan" accessibilityState={{ busy: true }} style={{ gap: 14 }}>
  <View style={{ backgroundColor: colors.primarySoft, borderRadius: 20, padding: 20, flexDirection: 'row', gap: 18, alignItems: 'center' }}>
   <SkeletonBlock width={104} height={104} radius={52} />
   <View style={{ flex: 1, gap: 10 }}><SkeletonBlock width="60%" /><SkeletonBlock width="85%" height={20} /></View>
  </View>
  <SkeletonBlock width="50%" height={18} />
  <RowSkeleton /><RowSkeleton /><RowSkeleton />
 </View>;
}
