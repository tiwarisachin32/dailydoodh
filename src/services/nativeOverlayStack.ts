type OverlayCloseHandler = () => void;

interface OverlayEntry {
  id: number;
  close: OverlayCloseHandler;
}

let nextOverlayId = 1;
const overlayStack: OverlayEntry[] = [];

/**
 * Registers a modal, drawer, menu, or sheet so Android hardware back dismisses it first.
 */
export function registerBackOverlay(close: OverlayCloseHandler): () => void {
  const id = nextOverlayId++;
  overlayStack.push({ id, close });
  return () => {
    const idx = overlayStack.findIndex((entry) => entry.id === id);
    if (idx !== -1) {
      overlayStack.splice(idx, 1);
    }
  };
}

export function getOpenBackOverlayCount(): number {
  return overlayStack.length;
}

export function clearAllBackOverlays(): void {
  overlayStack.length = 0;
}

export function dismissRegisteredBackOverlay(): boolean {
  const top = overlayStack.pop();
  if (!top) return false;
  try {
    top.close();
  } catch {
    // Ignore errors from unmounted overlay handlers
  }
  return true;
}

/**
 * Fallback DOM check so existing modals, alert dialogs, and expanded popovers/menus
 * dismiss cleanly on Android hardware back without modifying every modal component.
 */
export function tryDismissDomOverlay(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }

  // 1. Registered overlay stack takes highest priority.
  if (dismissRegisteredBackOverlay()) {
    return true;
  }

  // 2. Open modal dialog or alertdialog.
  const dialogs = document.querySelectorAll<HTMLElement>(
    '[role="dialog"][aria-modal="true"], [role="alertdialog"]'
  );
  if (dialogs.length > 0) {
    const topDialog = dialogs[dialogs.length - 1];
    // Dispatch Escape first so React keydown listeners run cleanly.
    const escEvent = new KeyboardEvent('keydown', {
      key: 'Escape',
      code: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    topDialog.dispatchEvent(escEvent);
    document.dispatchEvent(escEvent);

    // If a dialog does not listen for Escape, click its close button if present.
    if (document.body.contains(topDialog)) {
      const closeBtn = topDialog.querySelector<HTMLButtonElement>(
        'button[aria-label*="close" i], button[aria-label*="dismiss" i], button[aria-label*="बंद"], button[aria-label*="మూసివేయి"], button[data-dialog-close]'
      );
      if (closeBtn && !closeBtn.disabled) {
        closeBtn.click();
      }
    }
    return true;
  }

  // 3. Open dropdown menus or expanded disclosure controls.
  const expanded = document.querySelector<HTMLElement>(
    '[aria-expanded="true"][aria-haspopup], [role="menu"]'
  );
  if (expanded) {
    const escEvent = new KeyboardEvent('keydown', {
      key: 'Escape',
      code: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    expanded.dispatchEvent(escEvent);
    document.dispatchEvent(escEvent);
    if (expanded.getAttribute('aria-expanded') === 'true') {
      expanded.click();
    }
    return true;
  }

  return false;
}
