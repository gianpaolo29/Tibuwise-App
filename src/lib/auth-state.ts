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
  listeners.forEach((fn) => fn());
}
