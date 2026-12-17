import { useMemo } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, Heading, Notice, Screen } from '../../src/components/ui';
import { useToast } from '../../src/components/Toast';
import { supabase } from '../../src/lib/supabase';
import { FeedbackForm } from '../../src/feedback/FeedbackForm';
import { createFeedbackService } from '../../src/feedback/service';

export default function Feedback() {
 const { from } = useLocalSearchParams<{ from?: string }>();
 const toast = useToast();
 const service = useMemo(() => supabase ? createFeedbackService(supabase) : null, []);
 // Tabs "back" jumps to Home, so return to the screen the person came from instead.
 const origin = typeof from === 'string' && from.startsWith('/') && !from.startsWith('/feedback') && !from.startsWith('//') ? from : '/';
 function leave() { router.replace(origin as '/'); }
 return <Screen><Heading compact title="Send feedback" subtitle="Tell us what helps, what is confusing and what is missing. Every message is read by the Wedflow team." />
  <Card>{service ? <FeedbackForm key={from ?? 'feedback'}
   onSubmit={(draft) => service.submit(draft, { screen: typeof from === 'string' ? from : '', platform: Platform.OS, appVersion: Constants.expoConfig?.version ?? '' })}
   onDone={() => { toast({ message: 'Thank you. Your feedback was sent.' }); leave(); }} />
   : <Notice error>Feedback is unavailable because the app is not connected.</Notice>}</Card>
  <Button secondary title="Back" onPress={leave} />
 </Screen>;
}
