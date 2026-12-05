'use client';

import { useEffect } from 'react';
import toast from 'react-hot-toast';
import { api, API_URL } from '@/lib/api';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64  = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw     = window.atob(base64);
  return Uint8Array.from(Array.from(raw).map((c) => c.charCodeAt(0)));
}

async function subscribeToPush(reg: ServiceWorkerRegistration) {
  try {
    const existing = await reg.pushManager.getSubscription();
    if (existing) return;
    const { data } = await api.get('/push/vapid-public-key');
    if (!data?.publicKey) return;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly:      true,
      applicationServerKey: urlBase64ToUint8Array(data.publicKey),
    });
    await api.post('/push/subscribe', sub.toJSON());
  } catch {
    // Permission denied or VAPID not configured — silent
  }
}

// Show a persistent toast — user can tap to activate the waiting worker
function showUpdateToast(worker: ServiceWorker) {
  toast(
    (t) => (
      <div className="flex items-center gap-3">
        <span className="font-body text-sm">New version available</span>
        <button
          onClick={() => {
            toast.dismiss(t.id);
            // Tell the waiting SW to skip waiting and take over
            worker.postMessage({ type: 'SKIP_WAITING' });
          }}
          className="text-xs bg-gold-500 text-white px-2.5 py-1 rounded-lg font-body hover:bg-gold-600 transition-colors whitespace-nowrap"
        >
          Update now
        </button>
      </div>
    ),
    {
      id:        'sw-update',  // never stack duplicates
      duration:  Infinity,     // stays until dismissed or acted on
      icon:      '🔄',
      style: {
        background:   '#251e1a',
        color:        '#faf6ef',
        fontFamily:   'Lato, sans-serif',
        borderRadius: '0.75rem',
        border:       '1px solid #655444',
      },
    }
  );
}

export default function ServiceWorkerRegistrar() {
  useEffect(() => {
    // Only in production — a SW in dev caches stale bundles and breaks HMR
    if (process.env.NODE_ENV !== 'production') return;
    if (!('serviceWorker' in navigator)) return;

    let cancelled      = false;
    let refreshing     = false;
    let updateInterval: ReturnType<typeof setInterval> | undefined;
    let pushTimer:      ReturnType<typeof setTimeout>  | undefined;
    let registration:   ServiceWorkerRegistration | null = null;

    // Only reload on a controller swap if this page was already controlled
    // (i.e. an update was applied) — not on the very first install/claim.
    const hadController = !!navigator.serviceWorker.controller;
    const onControllerChange = () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    const checkForUpdate = () => { registration?.update().catch(() => {}); };
    const onVisibility   = () => {
      if (document.visibilityState === 'visible') checkForUpdate();
    };

    navigator.serviceWorker
      .register(`/sw.js?api=${encodeURIComponent(API_URL)}`, { scope: '/' })
      .then(async (reg) => {
        if (cancelled) return;
        registration = reg;

        // ── Update detection ───────────────────────────────────────────
        // Check for updates every 5 minutes while page is open
        updateInterval = setInterval(checkForUpdate, 5 * 60 * 1000);

        // Also check when user comes back to the tab
        document.addEventListener('visibilitychange', onVisibility);

        // Listen for a new service worker being installed (new version ready)
        const handleUpdateFound = () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            // New SW installed and waiting — there's an old one still running
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              showUpdateToast(newWorker);
            }
          });
        };

        reg.addEventListener('updatefound', handleUpdateFound);

        // If there's already a waiting SW when the page loads, show the toast
        if (reg.waiting && navigator.serviceWorker.controller) {
          showUpdateToast(reg.waiting);
        }

        // ── Push notifications — request after 4s delay ───────────────
        pushTimer = setTimeout(async () => {
          if (cancelled || !('PushManager' in window)) return;
          if (Notification.permission === 'granted') {
            await subscribeToPush(reg);
          } else if (Notification.permission === 'default') {
            const permission = await Notification.requestPermission();
            if (permission === 'granted') await subscribeToPush(reg);
          }
        }, 4000);
      })
      .catch(() => { /* registration failed — app works without SW */ });

    return () => {
      cancelled = true;
      if (updateInterval) clearInterval(updateInterval);
      if (pushTimer)      clearTimeout(pushTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  return null;
}
