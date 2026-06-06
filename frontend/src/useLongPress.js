import { useRef, useCallback } from 'react';

// Detects a long press (touch hold or mouse hold) and right-click, while still
// firing a normal click otherwise. Returns handlers to spread onto an element.
export function useLongPress({ onLongPress, onClick, delay = 450, moveTolerance = 10 }) {
  const timer = useRef(null);
  const fired = useRef(false);
  const start = useRef(null);

  const clear = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const onPointerDown = useCallback(
    (e) => {
      // Only primary button for mouse; touch/pen always.
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      fired.current = false;
      start.current = { x: e.clientX, y: e.clientY };
      timer.current = setTimeout(() => {
        fired.current = true;
        onLongPress?.(e);
      }, delay);
    },
    [onLongPress, delay]
  );

  const onPointerMove = useCallback(
    (e) => {
      if (!start.current) return;
      const dx = Math.abs(e.clientX - start.current.x);
      const dy = Math.abs(e.clientY - start.current.y);
      if (dx > moveTolerance || dy > moveTolerance) clear();
    },
    [clear, moveTolerance]
  );

  const onPointerUp = useCallback(() => clear(), [clear]);
  const onPointerLeave = useCallback(() => clear(), [clear]);

  const onClickWrapped = useCallback(
    (e) => {
      if (fired.current) {
        // Long press already handled this interaction — swallow the click.
        e.preventDefault();
        e.stopPropagation();
        fired.current = false;
        return;
      }
      onClick?.(e);
    },
    [onClick]
  );

  const onContextMenu = useCallback(
    (e) => {
      e.preventDefault();
      clear();
      onLongPress?.(e);
    },
    [onLongPress, clear]
  );

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerLeave,
    onClick: onClickWrapped,
    onContextMenu,
  };
}
