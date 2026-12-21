import * as Haptics from 'expo-haptics';

let enabled = true;

/** Follows the Settings switch. */
export const setHapticsEnabled = (value: boolean) => {
  enabled = value;
};

/** One small vocabulary of touch feedback, so the same kind of moment always feels the same. */
export const haptic = {
  /** Moving between choices: tabs, toggles, pickers. */
  select: () => enabled && void Haptics.selectionAsync(),
  /** A press that lands: buttons, picking something up. */
  tap: () => enabled && void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  /** Something that worked. */
  success: () => enabled && void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  /** Something that did not. */
  error: () => enabled && void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
};
