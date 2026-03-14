import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/lib/theme';

type Props = {
  title: string;
  value: string;
  subtitle?: string;
  accent?: string;
};

export function SummaryCard({ title, value, subtitle, accent }: Props) {
  const { colors } = useTheme();
  const accentColor = accent ?? colors.primary;

  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <Text style={[styles.title, { color: colors.textSecondary }]}>{title}</Text>
      <Text style={[styles.value, { color: accentColor }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {subtitle ? <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={1}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  title: { fontSize: 11, marginBottom: 6, fontWeight: '500' },
  value: { fontSize: 18, fontWeight: '700' },
  subtitle: { fontSize: 11, marginTop: 4 },
});
