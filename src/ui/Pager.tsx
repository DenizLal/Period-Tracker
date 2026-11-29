import React, { useEffect, useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Platform, ScrollView, View } from 'react-native';

/**
 * Swipe left/right between pages (previous · current · next), e.g. months or
 * days. After each swipe the parent moves `onChange(-1 | 1)` and the pager
 * silently recentres, so you can keep swiping forever.
 */
export function Pager({ render, onChange, style }: { render: (offset: -1 | 0 | 1) => React.ReactNode; onChange: (dir: -1 | 1) => void; style?: object }) {
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [width, setWidth] = useState(0);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Recentre on the middle page whenever the width is known or the content moved.
  const recentre = () => ref.current?.scrollTo({ x: width, animated: false });
  useEffect(() => {
    if (width) recentre();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);

  const settle = (x: number) => {
    if (!width) return;
    const page = Math.round(x / width);
    if (page === 0 || page === 2) {
      onChange(page === 0 ? -1 : 1);
      // Let the new content render, then jump back to the middle without animation.
      requestAnimationFrame(recentre);
    }
  };

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => settle(e.nativeEvent.contentOffset.x);
  // Web has no momentum events: settle shortly after scrolling stops.
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (Platform.OS !== 'web') return;
    const x = e.nativeEvent.contentOffset.x;
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => settle(x), 140);
  };

  return (
    <View style={style} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      {width ? (
        <ScrollView
          ref={ref}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: width, y: 0 }}
          onMomentumScrollEnd={onMomentumEnd}
          onScroll={onScroll}
          scrollEventThrottle={32}
        >
          {([-1, 0, 1] as const).map((o) => (
            // Only the middle page is read out by VoiceOver; the others are just there for the swipe.
            <View key={o} style={{ width }} aria-hidden={o !== 0}>
              {render(o)}
            </View>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}
