import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme/tokens';
import { passwordRules } from './validation';

// Live checklist shown under a new-password field.
export function PasswordRules({ password }: { password: string }) {
  return <View style={s.list} accessibilityLabel="Password requirements">
    {passwordRules.map((rule) => {
      const met = rule.test(password);
      return <View key={rule.key} style={s.row} accessibilityLabel={`${rule.label}: ${met ? 'met' : 'not met yet'}`}>
        <Text style={[s.mark, met && s.met]}>{met ? '✓' : '○'}</Text>
        <Text style={[s.label, met && s.met]}>{rule.label}</Text>
      </View>;
    })}
  </View>;
}
const s = StyleSheet.create({
  list: { gap: 4, marginTop: -4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mark: { width: 16, textAlign: 'center', fontFamily: fonts.semibold, fontSize: 14, color: colors.muted },
  label: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  met: { color: colors.primary },
});
