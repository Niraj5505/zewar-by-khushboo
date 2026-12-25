import { useEffect, useRef } from 'react';
import { useCmsStore } from '../lib/cmsStore';

/**
 * useAutoSync: Real-time background sync hook for Zewar Admin Portal.
 * - Polls MongoDB every 8 seconds in the background.
 * - Instantly refetches when tab visibility returns.
 * - Listens for real-time BroadcastChannel events from the checkout storefront.
 */
export function useAutoSync(intervalMs = 8000) {
  const fetchLiveAdminData = useCmsStore((s) => s.fetchLiveAdminData);
  const currentAdmin = useCmsStore((s) => s.currentAdmin);
  const addOrder = useCmsStore((s) => s.addOrder);
  const newOrderAlert = useCmsStore((s) => s.newOrderAlert);
  const setNewOrderAlert = useCmsStore((s) => s.setNewOrderAlert);

  const timerRef = useRef(null);

  // 1. Initial fetch on mount & recurring background timer (only when logged in)
  useEffect(() => {
    if (!currentAdmin?.token) return;

    fetchLiveAdminData(false);

    timerRef.current = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        fetchLiveAdminData(true);
      }
    }, intervalMs);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [fetchLiveAdminData, intervalMs, currentAdmin?.token]);

  // 2. Instant sync when browser tab becomes active
  useEffect(() => {
    if (!currentAdmin?.token) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchLiveAdminData(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [fetchLiveAdminData, currentAdmin?.token]);

  // 3. Real-time BroadcastChannel for cross-tab checkout & review events
  useEffect(() => {
    if (typeof window === 'undefined' || !window.BroadcastChannel || !currentAdmin?.token) return;

    let channel;
    try {
      channel = new BroadcastChannel('zewar_store_sync');
      channel.onmessage = (event) => {
        if (event.data?.type === 'ORDER_PLACED' && event.data?.order) {
          addOrder(event.data.order);
          fetchLiveAdminData(true);
        } else if (event.data?.type === 'REVIEW_SUBMITTED') {
          fetchLiveAdminData(true);
        }
      };
    } catch (err) {
      console.warn('BroadcastChannel not supported or error:', err);
    }

    return () => {
      if (channel) channel.close();
    };
  }, [addOrder, fetchLiveAdminData, currentAdmin?.token]);

  return { newOrderAlert, clearAlert: () => setNewOrderAlert(null) };
}

