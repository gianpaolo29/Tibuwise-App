// Notify balance hook to re-fetch when goals change (create, cancel, complete)
type Listener = () => void;
const listeners: Listener[] = [];

export function onGoalChange(fn: Listener) {
  listeners.push(fn);
  return () => {
    const i = listeners.indexOf(fn);
    if (i >= 0) listeners.splice(i, 1);
  };
}

export function notifyGoalChanged() {
  listeners.forEach((fn) => fn());
}
