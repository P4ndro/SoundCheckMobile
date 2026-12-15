import { useEffect, useRef, useState } from 'react';
import { Keyboard, LayoutAnimation, Platform, type HostInstance } from 'react-native';

/**
 * How far to lift a screen's bottom edge so the keyboard does not cover it.
 * Measures where the view really sits, so headers and tab bars are accounted for.
 * Android resizes the window by itself, so the lift stays 0 there.
 */
export function useKeyboardLift() {
  const ref = useRef<HostInstance>(null);
  const bottom = useRef(0);
  const [lift, setLift] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const subscription = Keyboard.addListener('keyboardWillChangeFrame', (event) => {
      LayoutAnimation.configureNext({ duration: event.duration, update: { type: LayoutAnimation.Types.keyboard } });
      setLift(Math.max(0, bottom.current - event.endCoordinates.screenY));
    });
    return () => subscription.remove();
  }, []);

  const onLayout = () => {
    ref.current?.measureInWindow((_x, y, _width, height) => {
      bottom.current = y + height;
    });
  };

  return { ref, lift, onLayout };
}
