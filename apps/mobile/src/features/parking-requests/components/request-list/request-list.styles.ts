import { StyleSheet } from 'react-native';
import { colors, radius } from '@/theme/tokens';

export const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  content: {
    overflow: 'hidden',
    borderRadius: radius.md,
  },
  emptyContent: {
    flexGrow: 1,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
});
