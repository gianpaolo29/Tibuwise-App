// Simple global auth state so pair screen can tell layout to re-check
type Listener = () => void;
const listeners: Listener[] = [];

export function onAuthChange(fn: Listener) {
  listeners.push(fn);
  return () => {
    const i = listeners.indexOf(fn);
    if (i >= 0) listeners.splice(i, 1);
  };
}

export function notifyAuthChanged() {
  [...listeners].forEach((fn) => { try { fn(); } catch {} });
}

// Profile change notifier so home screen updates when name/avatar changes
const profileListeners: Listener[] = [];

export function onProfileChange(fn: Listener) {
  profileListeners.push(fn);
  return () => {
    const i = profileListeners.indexOf(fn);
    if (i >= 0) profileListeners.splice(i, 1);
  };
}

export function notifyProfileChanged() {
  [...profileListeners].forEach((fn) => { try { fn(); } catch {} });
}
