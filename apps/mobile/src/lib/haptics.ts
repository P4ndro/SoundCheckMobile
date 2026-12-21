import * as Haptics from 'expo-haptics';

/** One small vocabulary of touch feedback, so the same kind of moment always feels the same. */
export const haptic = {
  /** Moving between choices: tabs, toggles, pickers. */
  select: () => void Haptics.selectionAsync(),
  /** A press that lands: buttons, picking something up. */
  tap: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  /** Something that worked. */
  success: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  /** Something that did not. */
  error: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
};
