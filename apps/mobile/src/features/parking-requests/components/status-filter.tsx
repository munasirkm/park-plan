import { PARKING_STATUS_LABELS, PARKING_STATUSES, type ParkingStatus } from '@park/shared';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { colors, fontSize, radius, spacing } from '@/theme/tokens';

export interface StatusFilterProps {
  value?: ParkingStatus | undefined;
  onChange: (status: ParkingStatus | undefined) => void;
}

const OPTIONS: { status: ParkingStatus | undefined; label: string }[] = [
  { status: undefined, label: 'All' },
  ...PARKING_STATUSES.map((status) => ({ status, label: PARKING_STATUS_LABELS[status] })),
];

export function StatusFilter({ value, onChange }: StatusFilterProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.chips}
    >
      {OPTIONS.map(({ status, label }) => {
        const selected = status === value;
        return (
          <Pressable
            key={label}
            role="button"
            aria-selected={selected}
            onPress={() => onChange(status)}
            style={[styles.chip, selected && styles.chipSelected]}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
  },
  chips: {
    gap: spacing.sm,
  },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  label: {
    color: colors.text,
    fontSize: fontSize.md,
  },
  labelSelected: {
    color: colors.onPrimary,
    fontWeight: '600',
  },
});
