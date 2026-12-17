import { Pressable, Text, View } from 'react-native';
import { useFonts } from 'expo-font';
import { router, Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/auth/AuthProvider';
import { Button, Heading, Loading, Notice, Screen } from '../src/components/ui';
import { environment } from '../src/config/environment';
import { colors } from '../src/theme/tokens';
import { HostingBadge } from '../src/components/HostingBadge';

function Navigation() {
  const { session, loading, recovery, startupError, retrySession } = useAuth();
  if (loading) return <Loading />;
  if (startupError) return <Screen><Heading title="Let’s reconnect." /><Notice error>Your saved session could not be restored. Please retry.</Notice>
    <Button title="Retry" onPress={() => { void retrySession(); }} /></Screen>;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
    <Stack.Screen name="index" /><Stack.Screen name="demo" /><Stack.Screen name="privacy" /><Stack.Screen name="terms" />
    <Stack.Protected guard={!environment.ready}><Stack.Screen name="setup" /></Stack.Protected>
    <Stack.Protected guard={environment.ready}>
      <Stack.Screen name="auth/callback" /><Stack.Screen name="join" />
      <Stack.Protected guard={!session}>
        <Stack.Screen name="auth/sign-in" /><Stack.Screen name="auth/register" /><Stack.Screen name="auth/forgot-password" />
      </Stack.Protected>
      <Stack.Protected guard={!!session && recovery}><Stack.Screen name="auth/update-password" /></Stack.Protected>
      <Stack.Protected guard={!!session && !recovery}><Stack.Screen name="(tabs)" /></Stack.Protected>
    </Stack.Protected>
  </Stack>;
}
export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    Inter_400Regular: require('@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf'),
    Inter_500Medium: require('@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf'),
    Inter_600SemiBold: require('@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf'),
    PlayfairDisplay_600SemiBold: require('@expo-google-fonts/playfair-display/600SemiBold/PlayfairDisplay_600SemiBold.ttf'),
  });
  if (!loaded && !fontError) return null;
  return <SafeAreaProvider><AuthProvider><StatusBar style="dark" /><View style={{flex:1}}><Navigation /><HostingBadge /></View></AuthProvider></SafeAreaProvider>;
}

// Shown instead of a blank page if a screen crashes while rendering. Kept free of fonts and
// providers so it still works when those are what failed. Never shows the raw error.
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const action = (label: string, onPress: () => void, primary = false) => <Pressable accessibilityRole="button" onPress={onPress}
    style={{ minHeight: 48, borderRadius: 14, paddingHorizontal: 20, justifyContent: 'center', alignItems: 'center', backgroundColor: primary ? colors.primary : colors.surface, borderWidth: 1, borderColor: colors.primary }}>
    <Text style={{ color: primary ? colors.onPrimary : colors.primary, fontSize: 16, fontWeight: '600' }}>{label}</Text></Pressable>;
  return <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: 32 }}>
    <View style={{ maxWidth: 480, width: '100%', alignSelf: 'center', gap: 16 }}>
      <Text accessibilityRole="header" style={{ fontSize: 26, fontWeight: '600', color: colors.text }}>Something went wrong on this screen.</Text>
      <Text style={{ fontSize: 15, lineHeight: 23, color: colors.muted }}>Your saved plan is safe. Try again, or go back to the home screen. If it keeps happening, tell us with Send feedback.</Text>
      {action('Try again', () => { void retry(); }, true)}
      {action('Go to home', () => { router.replace('/'); })}
    </View>
  </View>;
}
