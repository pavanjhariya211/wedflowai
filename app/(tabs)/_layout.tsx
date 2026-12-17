import { router, Tabs, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { ComponentProps } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WeddingProvider, useWedding } from '../../src/wedding/WeddingProvider';
import { useAuth } from '../../src/auth/AuthProvider';
import { colors, fonts } from '../../src/theme/tokens';
import { ToastProvider } from '../../src/components/Toast';
type NavigationBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];
const icons = { index: 'home-outline', tasks: 'checkbox-outline', timeline: 'calendar-outline', family: 'people-outline' } as const;
const labels: Record<string,string> = { index: 'Home', tasks: 'Tasks', timeline: 'Timeline', family: 'Family' };
const hints: Record<string,string> = { index: 'What needs you next', tasks: 'Everything to do', timeline: 'Ceremonies and dates', family: 'Who is helping' };
const visible = ['index','tasks','timeline','family'];
function NavigationBar({ state, emitter, navigateToTab }: NavigationBarProps) {
 const { width } = useWindowDimensions(); const { bottom } = useSafeAreaInsets(); const wide = width >= 1000;
 return <View style={[nav.bar, wide ? nav.rail : { paddingBottom: Math.max(8,bottom), paddingTop: 8 }]}>
  {wide ? <View style={nav.brand}><View style={nav.logo}><Ionicons name="heart-outline" color="#FFF" size={24} /></View><Text style={nav.brandName}>Wedflow</Text><Text style={nav.tagline}>Your shared wedding planner</Text></View> : null}
  <View style={wide ? nav.links : nav.mobileLinks}>{[...state.routes].filter(route => visible.includes(route.name)).sort((a,b) => visible.indexOf(a.name)-visible.indexOf(b.name)).map((route) => {
   const current = state.routes[state.index]?.name ?? 'index';
   const selected = route.name === current;
   return <Pressable key={route.key} accessibilityRole="tab" accessibilityLabel={labels[route.name]}
    accessibilityState={{ selected }} onPress={() => {
     const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
     if (!selected && !event.defaultPrevented) navigateToTab(route.key);
    }} onLongPress={() => emitter.emit({type:'tabLongPress',target:route.key})}
    style={({ pressed }) => [nav.link, wide ? nav.railLink : nav.mobileLink, selected && nav.selected, pressed && { opacity: 0.65 }]}>
    <Ionicons name={icons[route.name as keyof typeof icons]} size={wide ? 22 : 21} color={selected ? colors.primary : colors.muted} />
    {wide ? <View style={{flex:1}}><Text style={[nav.railLabel, selected && { color: colors.primary }]}>{labels[route.name]}</Text><Text style={nav.hint}>{hints[route.name]}</Text></View>
     : <Text style={[nav.label, selected && { color: colors.primary, fontFamily: fonts.semibold }]}>{labels[route.name]}</Text>}
   </Pressable>;
  })}</View>
  {wide ? <Pressable accessibilityRole="link" accessibilityLabel="See the sample wedding" onPress={() => router.push('/demo')} style={({pressed}) => [nav.footer, pressed && {opacity:0.7}]}><Ionicons name="eye-outline" size={20} color={colors.primary} /><Text style={nav.railLabel}>Sample wedding</Text><Text style={nav.tagline}>See how a fully planned wedding looks.</Text></Pressable> : null}
 </View>;
}
function TabNavigator() {
 const { width } = useWindowDimensions();
 const { wedding } = useWedding(); const { top } = useSafeAreaInsets(); const pathname = usePathname();
 return <View style={{flex:1}}><ToastProvider><View style={[nav.header,{paddingTop:Math.max(12,top)}]}>{width >= 1000 ? <Text numberOfLines={1} style={nav.weddingName}>{wedding?.title ?? 'Your wedding'}</Text> : <Text style={nav.wordmark}>Wedflow</Text>}<View style={nav.actions}><Pressable accessibilityRole="button" accessibilityLabel="Send feedback" onPress={() => router.push({ pathname: '/feedback', params: { from: pathname } })} style={({pressed}) => [nav.workspace, pressed && {opacity:0.6}]}><Ionicons name="chatbubble-ellipses-outline" size={20} color={colors.primary}/>{width >= 1000 ? <Text style={nav.workspaceName}>Feedback</Text> : null}</Pressable><Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings')} style={({pressed}) => [nav.workspace, pressed && {opacity:0.6}]}>{width >= 1000 ? null : <Text numberOfLines={1} style={nav.workspaceName}>{wedding?.title ?? ''}</Text>}<Ionicons name="settings-outline" size={20} color={colors.primary}/>{width >= 1000 ? <Text style={nav.workspaceName}>Settings</Text> : null}</Pressable></View></View><Tabs tabBar={(props) => <NavigationBar {...props} />} screenOptions={{ headerShown: false, tabBarPosition: width >= 1000 ? 'left' : 'bottom', sceneStyle: { backgroundColor: colors.background } }}>
  <Tabs.Screen name="index" options={{ title: 'Home' }} /><Tabs.Screen name="tasks" options={{ title: 'Tasks' }} />
  <Tabs.Screen name="timeline" options={{ title: 'Timeline' }} /><Tabs.Screen name="family" options={{ title: 'Family' }} />
  <Tabs.Screen name="shopping" options={{ title: 'Shopping' }} /><Tabs.Screen name="settings" options={{ title: 'Settings' }} /><Tabs.Screen name="feedback" options={{ title: 'Feedback' }} />
 </Tabs></ToastProvider></View>;
}
export default function TabLayout() {
 const { session } = useAuth(); return <WeddingProvider key={session?.user.id}><TabNavigator /></WeddingProvider>;
}
const nav = StyleSheet.create({
 header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:16,paddingHorizontal:24,paddingBottom:12,backgroundColor:colors.surface,borderBottomWidth:1,borderBottomColor:colors.border}, wordmark:{fontFamily:fonts.semibold,fontSize:22,color:colors.primary},workspace:{flexDirection:'row',alignItems:'center',gap:6,minHeight:48,minWidth:40,justifyContent:'center',flexShrink:1},actions:{flexDirection:'row',alignItems:'center',gap:14,flexShrink:1},workspaceName:{fontFamily:fonts.medium,fontSize:13,color:colors.text,flexShrink:1},weddingName:{fontFamily:fonts.semibold,fontSize:18,color:colors.text,flexShrink:1},
 bar: { backgroundColor: colors.surface, borderColor: colors.border }, rail: { width: 224, borderRightWidth: 1, paddingHorizontal: 18, paddingVertical: 32 },
 mobileLinks: { flexDirection: 'row', justifyContent: 'space-around', gap: 2, paddingHorizontal: 6 }, links: { gap: 8 },
 brand: { marginBottom: 42, gap: 12, paddingHorizontal: 12 }, logo: { width: 42, height: 46, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
 brandName: { fontFamily: fonts.display, fontSize: 30, color: colors.primary }, tagline: { fontFamily: fonts.body, fontSize: 11, lineHeight: 19, color: colors.muted },
 link: { alignItems: 'center', borderRadius: 12, minHeight: 54 }, railLink: { flexDirection: 'row', gap: 12, paddingHorizontal: 14, paddingVertical: 10 }, mobileLink: { flex: 1, paddingVertical: 7, gap: 4 },
 selected: { backgroundColor: colors.primarySoft }, label: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 17, color: colors.muted, flexShrink: 1 },
 footer: { marginTop: 'auto', padding: 14, gap: 6, backgroundColor: colors.warm, borderRadius: 14 },
 railLabel: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: colors.text }, hint: { fontFamily: fonts.body, fontSize: 11, lineHeight: 16, color: colors.muted },
});
