import { useEffect, useRef } from 'react';

/**
 * Shared modal/drawer fluidity & WCAG focus-restoration hook:
 * - Captures the focused trigger element when opened and restores focus cleanly on close.
 * - Integrates browser/mobile Back button (`popstate`) so Back dismisses the active modal
 *   rather than navigating out of the game.
 */
export function useModalAccessibility(open: boolean, onClose?: () => void) {
  const triggerRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;

    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) {
      triggerRef.current = active;
    }

    let closedViaPop = false;
    const hasClose = Boolean(onCloseRef.current);
    if (hasClose) {
      try {
        window.history.pushState({ waferOverlay: true }, '');
      } catch {
        // Ignore in sandboxed iframe/headless contexts without history state
      }
    }

    const onPopState = () => {
      if (!onCloseRef.current) return;
      closedViaPop = true;
      onCloseRef.current();
    };
    if (hasClose) {
      window.addEventListener('popstate', onPopState);
    }

    return () => {
      if (hasClose) {
        window.removeEventListener('popstate', onPopState);
        if (!closedViaPop) {
          try {
            if (window.history.state && (window.history.state as { waferOverlay?: boolean }).waferOverlay) {
              window.history.back();
            }
          } catch {
            // Safe fallback
          }
        }
      }
      const prev = triggerRef.current;
      if (prev && document.contains(prev)) {
        try {
          prev.focus({ preventScroll: true });
        } catch {
          // Safe fallback
        }
      }
    };
  }, [open]);
}
