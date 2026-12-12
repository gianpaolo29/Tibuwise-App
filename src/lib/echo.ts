import Echo from 'laravel-echo';
import { getApiBaseUrl, getAppToken } from './storage';

// pusher-js react-native bundle exports { Pusher } not a default constructor
const { Pusher } = require('pusher-js/react-native');

let echo: Echo<'reverb'> | null = null;

// Notify subscribers when Echo disconnects so they can re-subscribe
type DisconnectListener = () => void;
const disconnectListeners: DisconnectListener[] = [];

export function onEchoDisconnect(fn: DisconnectListener): () => void {
  disconnectListeners.push(fn);
  return () => {
    const i = disconnectListeners.indexOf(fn);
    if (i >= 0) disconnectListeners.splice(i, 1);
  };
}

/**
 * Get or create a singleton Echo instance.
 * Uses the app's bearer token for channel auth.
 */
export async function getEcho(): Promise<Echo<'reverb'>> {
  if (echo) return echo;

  const baseUrl = await getApiBaseUrl();
  const token = await getAppToken();

  if (!token) throw new Error('No app token — cannot connect Echo');

  // Strip /api suffix to get the base host URL
  const hostUrl = baseUrl.replace(/\/api\/?$/, '');
  const hostname = new URL(hostUrl).hostname;

  console.log('[Echo] Creating Pusher client, wsHost:', hostname, 'authEndpoint:', `${hostUrl}/broadcasting/auth`);

  // Create Pusher client directly to avoid constructor issues
  const client = new Pusher('7groippnffygb8lapfja', {
    wsHost: hostname,
    wsPort: 443,
    wssPort: 443,
    forceTLS: true,
    enabledTransports: ['ws', 'wss'],
    cluster: '',
    authEndpoint: `${hostUrl}/broadcasting/auth`,
    auth: {
      headers: { Authorization: `Bearer ${token}` },
    },
  });

  // Log connection state changes (warn-level to avoid red console spam)
  client.connection.bind('state_change', (states: { current: string; previous: string }) => {
    console.log('[Echo] Pusher state:', states.previous, '→', states.current);
  });
  client.connection.bind('error', () => {
    // Silently disconnect on error — will reconnect after next successful auth
    disconnectEcho();
  });

  echo = new Echo({
    broadcaster: 'reverb',
    client,
  });

  return echo;
}

/**
 * Disconnect and tear down the Echo instance.
 * Call on unpair or auth failure.
 */
export function disconnectEcho(): void {
  if (!echo) return;
  const ref = echo;
  echo = null; // null first to prevent re-entrant calls
  try { ref.disconnect(); } catch { /* ignore errors during teardown */ }
  disconnectListeners.forEach((fn) => fn());
}
