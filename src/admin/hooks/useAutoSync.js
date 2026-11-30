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
  const addOrder = useCmsStore((s) => s.addOrder);
  const newOrderAlert = useCmsStore((s) => s.newOrderAlert);
  const setNewOrderAlert = useCmsStore((s) => s.setNewOrderAlert);

  const timerRef = useRef(null);

  // 1. Initial fetch on mount & recurring background timer
  useEffect(() => {
    // Initial fetch
    fetchLiveAdminData(false);

    // Set recurring timer
    timerRef.current = setInterval(() => {
      // Only poll when page is visible to save battery/bandwidth
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        fetchLiveAdminData(true);
      }
    }, intervalMs);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [fetchLiveAdminData, intervalMs]);

  // 2. Instant sync when browser tab becomes active
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchLiveAdminData(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [fetchLiveAdminData]);

  // 3. Real-time BroadcastChannel for cross-tab checkout events
  useEffect(() => {
    if (typeof window === 'undefined' || !window.BroadcastChannel) return;

    let channel;
    try {
      channel = new BroadcastChannel('zewar_store_sync');
      channel.onmessage = (event) => {
        if (event.data?.type === 'ORDER_PLACED' && event.data?.order) {
          addOrder(event.data.order);
          // Refetch from MongoDB to ensure full database consistency
          fetchLiveAdminData(true);
        }
      };
    } catch (err) {
      console.warn('BroadcastChannel not supported or error:', err);
    }

    return () => {
      if (channel) channel.close();
    };
  }, [addOrder, fetchLiveAdminData]);

  return { newOrderAlert, clearAlert: () => setNewOrderAlert(null) };
}

