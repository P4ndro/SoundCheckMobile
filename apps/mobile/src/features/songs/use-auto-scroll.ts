import { useEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from 'react-native';

/** Scrolls a ScrollView at a steady speed until the end, or until the user drags it. */
export function useAutoScroll(pixelsPerSecond: number) {
  const ref = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);
  const viewHeight = useRef(0);
  const contentHeight = useRef(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let previous: number | null = null;

    const step = (time: number) => {
      if (previous !== null) {
        const end = Math.max(0, contentHeight.current - viewHeight.current);
        offset.current = Math.min(end, offset.current + (pixelsPerSecond * (time - previous)) / 1000);
        ref.current?.scrollTo({ y: offset.current, animated: false });
        if (offset.current >= end) return setPlaying(false);
      }
      previous = time;
      frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, pixelsPerSecond]);

  const scrollProps = {
    ref,
    scrollEventThrottle: 16,
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      // While playing we own the position; native events report it rounded.
      if (!playing) offset.current = event.nativeEvent.contentOffset.y;
    },
    onScrollBeginDrag: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = event.nativeEvent.contentOffset.y;
      setPlaying(false);
    },
    onLayout: (event: LayoutChangeEvent) => {
      viewHeight.current = event.nativeEvent.layout.height;
    },
    onContentSizeChange: (_width: number, height: number) => {
      contentHeight.current = height;
    },
  };

  return { playing, setPlaying, scrollProps };
}
