import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  INITIAL_PRODUCTS,
  INITIAL_CATEGORIES,
  INITIAL_ORDERS,
  INITIAL_RETURNS,
  INITIAL_CUSTOMERS,
  INITIAL_REVIEWS,
  INITIAL_COUPONS,
  INITIAL_ANNOUNCEMENT,
  INITIAL_HOMEPAGE_SECTIONS,
  INITIAL_POPUPS,
  INITIAL_NEWSLETTERS,
  INITIAL_PAGES,
  INITIAL_TESTIMONIALS,
  INITIAL_INSTAGRAM,
  INITIAL_SHIPPING_RULES,
  INITIAL_PINCODES,
  INITIAL_STORE_SETTINGS,
  INITIAL_PAYMENT_SETTINGS,
  INITIAL_EMAIL_SETTINGS,
  INITIAL_SEO_SETTINGS,
  INITIAL_USERS,
  INITIAL_AUDIT_LOGS,
} from './initialData';

export const broadcastSync = (type, payload = {}) => {
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try {
      const chan = new BroadcastChannel('zewar_store_sync');
      chan.postMessage({ type, ...payload, timestamp: Date.now() });
      setTimeout(() => chan.close(), 1000);
    } catch {
      // Safe fallback handled by polling
    }
  }
};

// Automatically purge legacy bloated localStorage key so browsers recover cleanly
if (typeof window !== 'undefined') {
  try {
    window.localStorage.removeItem('zewar-cms-v2');
  } catch {
    // ignore
  }
}

const safeStorage = {
  getItem: (name) => {
    try {
      return typeof window !== 'undefined' ? window.localStorage.getItem(name) : null;
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(name, value);
      }
    } catch {
      // Never crash admin actions if browser localStorage quota is exceeded
      try {
        window.localStorage.removeItem(name);
      } catch {
        // ignore
      }
    }
  },
  removeItem: (name) => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(name);
      }
    } catch {
      // ignore
    }
  },
};

const stripHeavyFields = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  const copy = { ...obj };
  if (Array.isArray(copy.images)) {
    copy.images = copy.images.map((u) =>
      typeof u === 'string' && u.startsWith('data:') ? '[uploaded-image]' : u
    );
  }
  if (typeof copy.ogImage === 'string' && copy.ogImage.startsWith('data:')) {
    copy.ogImage = '[uploaded-image]';
  }
  return copy;
};

export const useCmsStore = create(
  persist(
    (set, get) => ({
      // Current Admin Session (must be authenticated via /admin/login)
      currentAdmin: null,
      isSidebarCollapsed: false,
      isMobileSidebarOpen: false,
      globalSearchQuery: "",

      // Data collections
      products: INITIAL_PRODUCTS,
      categories: INITIAL_CATEGORIES,
      orders: INITIAL_ORDERS,
      returns: INITIAL_RETURNS,
      customers: INITIAL_CUSTOMERS,
      reviews: INITIAL_REVIEWS,
      coupons: INITIAL_COUPONS,
      announcement: INITIAL_ANNOUNCEMENT,
      homepageSections: INITIAL_HOMEPAGE_SECTIONS,
      popups: INITIAL_POPUPS,
      newsletters: INITIAL_NEWSLETTERS,
      pages: INITIAL_PAGES,
      testimonials: INITIAL_TESTIMONIALS,
      instagram: INITIAL_INSTAGRAM,
      shippingRules: INITIAL_SHIPPING_RULES,
      pincodes: INITIAL_PINCODES,
      storeSettings: INITIAL_STORE_SETTINGS,
      paymentSettings: INITIAL_PAYMENT_SETTINGS,
      emailSettings: INITIAL_EMAIL_SETTINGS,
      seoSettings: INITIAL_SEO_SETTINGS,
      users: INITIAL_USERS,
      auditLogs: INITIAL_AUDIT_LOGS,

      // Live Sync State
      isSyncing: false,
      lastSyncedAt: null,
      newOrderAlert: null,
      setNewOrderAlert: (alert) => set({ newOrderAlert: alert }),

      // UI Actions
      toggleSidebar: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ isSidebarCollapsed: collapsed }),
      toggleMobileSidebar: () => set((state) => ({ isMobileSidebarOpen: !state.isMobileSidebarOpen })),
      setMobileSidebarOpen: (open) => set({ isMobileSidebarOpen: open }),
      closeMobileSidebar: () => set({ isMobileSidebarOpen: false }),
      setGlobalSearchQuery: (query) => set({ globalSearchQuery: query }),

      // Admin Auth Actions
      loginAdmin: async (email, password) => {
        try {
          const res = await fetch('/api/auth/admin-login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data.success && data.user && data.token) {
            const userObj = {
              ...data.user,
              token: data.token,
            };
            set({ currentAdmin: userObj });
            get().addAuditLog('LOGIN', 'AUTH', userObj.id, null, { email: userObj.email });
            return { success: true, user: userObj };
          }
          return {
            success: false,
            error: data.message || 'Invalid credentials or inactive account',
          };
        } catch {
          return { success: false, error: 'Unable to reach authentication server.' };
        }
      },

      logoutAdmin: () => {
        const admin = get().currentAdmin;
        if (admin) {
          get().addAuditLog('LOGOUT', 'AUTH', admin.id, { email: admin.email }, null);
        }
        set({ currentAdmin: null });
      },

      switchRole: (role) => {
        set((state) => ({
          currentAdmin: state.currentAdmin ? { ...state.currentAdmin, role } : null,
        }));
      },

      // Audit Logger
      addAuditLog: (action, entity, entityId, before, after) => {
        const current = get().currentAdmin;
        const entry = {
          id: `AUD-${Date.now()}`,
          timestamp: new Date().toISOString(),
          userId: current ? current.id : 'anonymous',
          userName: current ? current.name : 'System',
          action,
          entity,
          entityId: String(entityId || ''),
          ip: "103.21.144.12",
          before: stripHeavyFields(before) || null,
          after: stripHeavyFields(after) || null,
        };
        set((state) => ({ auditLogs: [entry, ...state.auditLogs].slice(0, 50) }));
      },

      // PRODUCT MUTATIONS
      addProduct: async (productData) => {
        const tempProduct = {
          ...productData,
          id: productData.id || `prod-${Date.now()}`,
          updatedAt: new Date().toISOString(),
          variants: productData.variants || [],
        };
        const tok = get().currentAdmin?.token;
        try {
          const res = await fetch('/api/products/save', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
            },
            body: JSON.stringify({ action: 'save', product: tempProduct }),
          });
          if (res.status === 401) {
            set({ currentAdmin: null });
            return {
              success: false,
              error: 'Session expired. Please sign out and sign in again at /admin/login.',
            };
          }
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.success) {
            return {
              success: false,
              error: data.message || `Failed to save product (HTTP ${res.status}).`,
            };
          }
          const savedProduct = data.product || tempProduct;
          set((state) => ({
            products: [savedProduct, ...state.products.filter((p) => p.id !== savedProduct.id)],
          }));
          get().addAuditLog('CREATE', 'PRODUCT', savedProduct.id, null, savedProduct);
          broadcastSync('CATALOG_UPDATED');
          return { success: true, product: savedProduct };
        } catch (err) {
          return {
            success: false,
            error: err?.message || 'Network error while saving product.',
          };
        }
      },

      updateProduct: async (id, updates) => {
        const before = get().products.find((p) => p.id === id);
        const merged = {
          ...before,
          ...updates,
          id,
          // Keep existing SKU immutable on client side as well
          sku: before?.sku || updates?.sku,
          updatedAt: new Date().toISOString(),
        };
        const tok = get().currentAdmin?.token;
        try {
          const res = await fetch('/api/products/save', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
            },
            body: JSON.stringify({ action: 'save', product: merged }),
          });
          if (res.status === 401) {
            set({ currentAdmin: null });
            return {
              success: false,
              error: 'Session expired. Please sign out and sign in again at /admin/login.',
            };
          }
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.success) {
            return {
              success: false,
              error: data.message || `Failed to update product (HTTP ${res.status}).`,
            };
          }
          const savedProduct = data.product || merged;
          set((state) => ({
            products: state.products.map((p) => (p.id === id ? savedProduct : p)),
          }));
          get().addAuditLog('UPDATE', 'PRODUCT', id, before, savedProduct);
          broadcastSync('CATALOG_UPDATED');
          return { success: true, product: savedProduct };
        } catch (err) {
          return {
            success: false,
            error: err?.message || 'Network error while updating product.',
          };
        }
      },

      deleteProduct: async (id) => {
        const before = get().products.find((p) => p.id === id);
        const tok = get().currentAdmin?.token;
        try {
          const res = await fetch(`/api/products/save?id=${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: tok ? { Authorization: `Bearer ${tok}` } : {},
          });
          if (res.status === 401) {
            set({ currentAdmin: null });
            return {
              success: false,
              error: 'Session expired. Please sign in again at /admin/login.',
            };
          }
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.success) {
            return {
              success: false,
              error: data.message || `Failed to delete product (HTTP ${res.status}).`,
            };
          }
          set((state) => ({
            products: state.products.filter((p) => p.id !== id),
          }));
          get().addAuditLog('DELETE', 'PRODUCT', id, before, null);
          broadcastSync('CATALOG_UPDATED');
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: err?.message || 'Network error while deleting product.',
          };
        }
      },

      bulkUpdateProductStatus: async (ids, status) => {
        const before = get().products;
        set((state) => ({
          products: state.products.map((p) =>
            ids.includes(p.id) ? { ...p, status, updatedAt: new Date().toISOString() } : p
          ),
        }));
        const tok = get().currentAdmin?.token;
        try {
          const res = await fetch('/api/products/save', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
            },
            body: JSON.stringify({ action: 'bulk_status', ids, status }),
          });
          if (res.status === 401) {
            set({ currentAdmin: null, products: before });
            return { success: false, error: 'Session expired. Please sign in again.' };
          }
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.success) {
            set({ products: before });
            return { success: false, error: data.message || `Failed to update status (HTTP ${res.status}).` };
          }
          get().addAuditLog('BULK_STATUS_UPDATE', 'PRODUCT', ids.join(','), null, { status, count: ids.length });
          broadcastSync('CATALOG_UPDATED');
          return { success: true };
        } catch (err) {
          set({ products: before });
          return { success: false, error: err?.message || 'Network error updating products.' };
        }
      },

      updateProductStock: async (id, stock) => {
        const before = get().products.find((p) => p.id === id);
        set((state) => ({
          products: state.products.map((p) =>
            p.id === id ? { ...p, stock: Number(stock), updatedAt: new Date().toISOString() } : p
          ),
        }));
        const tok = get().currentAdmin?.token;
        try {
          const res = await fetch('/api/products/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
            body: JSON.stringify({ action: 'stock_update', id, stock }),
          });
          if (res.status === 401) {
            set({ currentAdmin: null });
            return { success: false, error: 'Session expired. Please sign in again.' };
          }
          if (!res.ok) {
            console.warn('Failed to update stock in MongoDB: HTTP', res.status);
            return { success: false, error: `HTTP ${res.status}` };
          }
          get().addAuditLog('STOCK_UPDATE', 'PRODUCT', id, { stock: before?.stock }, { stock });
          broadcastSync('INVENTORY_UPDATED', { id, stock });
          return { success: true };
        } catch (err) {
          console.warn('Failed to update stock in MongoDB:', err);
          return { success: false, error: err?.message };
        }
      },

      // CATEGORY MUTATIONS
      addCategory: async (category) => {
        const newCat = { ...category, id: category.id || `cat-${Date.now()}`, count: 0 };
        set((state) => ({ categories: [...state.categories, newCat] }));
        get().addAuditLog('CREATE', 'CATEGORY', newCat.id, null, newCat);
        broadcastSync('CATALOG_UPDATED');
        try {
          await fetch('/api/categories/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(get().currentAdmin?.token ? { Authorization: `Bearer ${get().currentAdmin.token}` } : {}) },
            body: JSON.stringify({ action: 'save', category: newCat }),
          });
        } catch (err) {
          console.warn('Failed to save category in MongoDB:', err);
        }
        return newCat;
      },

      updateCategory: async (id, updates) => {
        const before = get().categories.find((c) => c.id === id);
        set((state) => ({
          categories: state.categories.map((c) => (c.id === id ? { ...c, ...updates } : c)),
        }));
        const after = get().categories.find((c) => c.id === id);
        get().addAuditLog('UPDATE', 'CATEGORY', id, before, after);
        broadcastSync('CATALOG_UPDATED');
        try {
          await fetch('/api/categories/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(get().currentAdmin?.token ? { Authorization: `Bearer ${get().currentAdmin.token}` } : {}) },
            body: JSON.stringify({ action: 'save', category: after }),
          });
        } catch (err) {
          console.warn('Failed to update category in MongoDB:', err);
        }
        return after;
      },

      deleteCategory: async (id, reassignToId = null) => {
        const before = get().categories.find((c) => c.id === id);
        set((state) => ({
          categories: state.categories.filter((c) => c.id !== id),
          products: reassignToId
            ? state.products.map((p) => (p.category === id ? { ...p, category: reassignToId } : p))
            : state.products,
        }));
        get().addAuditLog('DELETE', 'CATEGORY', id, before, { reassignToId });
        broadcastSync('CATALOG_UPDATED');
        try {
          await fetch(`/api/categories/save?id=${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: get().currentAdmin?.token ? { Authorization: `Bearer ${get().currentAdmin.token}` } : {},
          });
        } catch (err) {
          console.warn('Failed to delete category from MongoDB:', err);
        }
      },

      reorderCategories: async (reordered) => {
        set({ categories: reordered });
        get().addAuditLog('REORDER', 'CATEGORY', 'ALL', null, { order: reordered.map((c) => c.id) });
        broadcastSync('CATALOG_UPDATED');
        try {
          await fetch('/api/categories/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(get().currentAdmin?.token ? { Authorization: `Bearer ${get().currentAdmin.token}` } : {}) },
            body: JSON.stringify({ action: 'reorder', categories: reordered }),
          });
        } catch (err) {
          console.warn('Failed to reorder categories in MongoDB:', err);
        }
      },

      // ORDER MUTATIONS & LIVE SYNC
      fetchOrders: async (silent = false) => {
        const tok = get().currentAdmin?.token;
        if (!tok) return get().orders;
        if (!silent) set({ isSyncing: true });
        try {
          const res = await fetch('/api/orders/list', {
            headers: { Authorization: `Bearer ${tok}` },
          });
          if (res.status === 401) {
            set({ currentAdmin: null, isSyncing: false });
            return get().orders;
          }
          if (res.ok) {
            const data = await res.json();
            if (data.success && Array.isArray(data.orders)) {
              set({ orders: data.orders, lastSyncedAt: new Date(), isSyncing: false });
              return data.orders;
            }
          }
        } catch (err) {
          console.warn('Failed to fetch orders from MongoDB:', err);
        }
        set({ isSyncing: false });
        return get().orders;
      },

      fetchProducts: async (silent = false) => {
        if (!silent) set({ isSyncing: true });
        try {
          const tok = get().currentAdmin?.token;
          const res = await fetch('/api/products/list', {
            headers: tok ? { Authorization: `Bearer ${tok}` } : {},
          });
          if (res.ok) {
            const data = await res.json();
            if (data.success && Array.isArray(data.products)) {
              set({ products: data.products, isSyncing: false });
              return data.products;
            }
          }
        } catch (err) {
          console.warn('Failed to fetch products from MongoDB:', err);
        }
        set({ isSyncing: false });
        return get().products;
      },

      fetchCategories: async () => {
        try {
          const res = await fetch('/api/categories/list');
          if (res.ok) {
            const data = await res.json();
            if (data.success && Array.isArray(data.categories)) {
              set({ categories: data.categories });
              return data.categories;
            }
          }
        } catch (err) {
          console.warn('Failed to fetch categories from MongoDB:', err);
        }
        return get().categories;
      },

      fetchCoupons: async () => {
        try {
          const tok = get().currentAdmin?.token;
          const res = await fetch('/api/coupons/list', {
            headers: tok ? { Authorization: `Bearer ${tok}` } : {},
          });
          if (res.ok) {
            const data = await res.json();
            if (data.success && Array.isArray(data.coupons)) {
              set({ coupons: data.coupons });
              return data.coupons;
            }
          }
        } catch (err) {
          console.warn('Failed to fetch coupons from MongoDB:', err);
        }
        return get().coupons;
      },

      fetchReviews: async (includeAll = false) => {
        try {
          const tok = get().currentAdmin?.token;
          const useAdminQuery = includeAll && Boolean(tok);
          const url = useAdminQuery ? '/api/reviews/list?status=all' : '/api/reviews/list?status=approved';
          const res = await fetch(url, {
            headers: useAdminQuery ? { Authorization: `Bearer ${tok}` } : {},
          });
          if (res.status === 401 && useAdminQuery) {
            set({ currentAdmin: null });
            return get().reviews;
          }
          if (res.ok) {
            const data = await res.json();
            if (data.success && Array.isArray(data.reviews)) {
              set({ reviews: data.reviews });
              return data.reviews;
            }
          }
        } catch (err) {
          console.warn('Failed to fetch reviews from MongoDB:', err);
        }
        return get().reviews;
      },

      fetchHomepageSections: async () => {
        try {
          const res = await fetch('/api/settings/homepage');
          if (res.ok) {
            const data = await res.json();
            if (data.success && Array.isArray(data.sections) && data.sections.length > 0) {
              set({ homepageSections: data.sections });
              return data.sections;
            }
          }
        } catch (err) {
          console.warn('Failed to fetch homepage sections from MongoDB:', err);
        }
        return get().homepageSections;
      },

      fetchStoreSettings: async () => {
        try {
          const res = await fetch('/api/settings/store');
          if (res.ok) {
            const data = await res.json();
            if (data.success && data.settings) {
              set({ storeSettings: { ...get().storeSettings, ...data.settings } });
              return data.settings;
            }
          }
        } catch (err) {
          console.warn('Failed to fetch store settings from MongoDB:', err);
        }
        return get().storeSettings;
      },

      fetchCustomers: async () => {
        const tok = get().currentAdmin?.token;
        if (!tok) return get().customers;
        try {
          const res = await fetch('/api/customers/list', {
            headers: { Authorization: `Bearer ${tok}` },
          });
          if (res.status === 401) {
            set({ currentAdmin: null });
            return get().customers;
          }
          if (res.ok) {
            const data = await res.json();
            if (data.success && Array.isArray(data.customers)) {
              set({ customers: data.customers });
              return data.customers;
            }
          }
        } catch (err) {
          console.warn('Failed to fetch customers from MongoDB:', err);
        }
        return get().customers;
      },

      fetchLiveAdminData: async (silent = false) => {
        const tok = get().currentAdmin?.token;
        if (!silent) set({ isSyncing: true });
        try {
          const prevOrders = get().orders;
          const [ordersRes, custRes, prodRes, catRes, revRes, homeRes, storeRes] = await Promise.all([
            tok ? fetch('/api/orders/list', { headers: { Authorization: `Bearer ${tok}` } }).catch(() => null) : Promise.resolve(null),
            tok ? fetch('/api/customers/list', { headers: { Authorization: `Bearer ${tok}` } }).catch(() => null) : Promise.resolve(null),
            fetch('/api/products/list', { headers: tok ? { Authorization: `Bearer ${tok}` } : {} }).catch(() => null),
            fetch('/api/categories/list').catch(() => null),
            fetch(tok ? '/api/reviews/list?status=all' : '/api/reviews/list?status=approved', {
              headers: tok ? { Authorization: `Bearer ${tok}` } : {},
            }).catch(() => null),
            fetch('/api/settings/homepage').catch(() => null),
            fetch('/api/settings/store', { headers: tok ? { Authorization: `Bearer ${tok}` } : {} }).catch(() => null),
          ]);

          if (ordersRes?.status === 401 || custRes?.status === 401 || (tok && revRes?.status === 401)) {
            set({ currentAdmin: null, isSyncing: false });
            return;
          }

          let latestNewOrder = null;

          if (ordersRes && ordersRes.ok) {
            const data = await ordersRes.json();
            if (data.success && Array.isArray(data.orders)) {
              if (prevOrders.length > 0 && data.orders.length > prevOrders.length) {
                const prevIds = new Set(prevOrders.map((o) => o.id));
                const newItems = data.orders.filter((o) => !prevIds.has(o.id));
                if (newItems.length > 0) {
                  latestNewOrder = newItems[0];
                }
              }
              set({ orders: data.orders });
            }
          }

          if (custRes && custRes.ok) {
            const custData = await custRes.json();
            if (custData.success && Array.isArray(custData.customers)) {
              set({ customers: custData.customers });
            }
          }

          if (prodRes && prodRes.ok) {
            const prodData = await prodRes.json();
            if (prodData.success && Array.isArray(prodData.products)) {
              set({ products: prodData.products });
            }
          }

          if (catRes && catRes.ok) {
            const catData = await catRes.json();
            if (catData.success && Array.isArray(catData.categories)) {
              set({ categories: catData.categories });
            }
          }

          if (revRes && revRes.ok) {
            const revData = await revRes.json();
            if (revData.success && Array.isArray(revData.reviews)) {
              set({ reviews: revData.reviews });
            }
          }

          if (homeRes && homeRes.ok) {
            const homeData = await homeRes.json();
            if (homeData.success && Array.isArray(homeData.sections) && homeData.sections.length > 0) {
              set({ homepageSections: homeData.sections });
            }
          }

          if (storeRes && storeRes.ok) {
            const storeData = await storeRes.json();
            if (storeData.success && storeData.settings) {
              set({ storeSettings: { ...get().storeSettings, ...storeData.settings } });
            }
          }

          set({
            lastSyncedAt: new Date(),
            isSyncing: false,
            ...(latestNewOrder && { newOrderAlert: latestNewOrder }),
          });

          return { success: true, latestNewOrder };
        } catch (err) {
          console.warn('Live admin data sync error:', err);
          set({ isSyncing: false });
          return { success: false, error: err.message };
        }
      },

      addOrder: (order) => {
        set((state) => ({
          orders: [order, ...state.orders.filter((o) => o.id !== order.id)],
          newOrderAlert: order,
          lastSyncedAt: new Date(),
        }));
      },

      updateOrderStatus: async (orderId, fulfillmentStatus, paymentStatus) => {
        const before = get().orders.find((o) => o.id === orderId);
        set((state) => ({
          orders: state.orders.map((o) => {
            if (o.id === orderId) {
              const updated = { ...o };
              if (fulfillmentStatus) updated.fulfillmentStatus = fulfillmentStatus;
              if (paymentStatus) updated.paymentStatus = paymentStatus;
              return updated;
            }
            return o;
          }),
        }));
        const after = get().orders.find((o) => o.id === orderId);
        get().addAuditLog('STATUS_CHANGE', 'ORDER', orderId, before, after);

        // Sync to MongoDB Atlas
        try {
          await fetch('/api/orders/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(get().currentAdmin?.token ? { Authorization: `Bearer ${get().currentAdmin.token}` } : {}) },
            body: JSON.stringify({ orderId, fulfillmentStatus, paymentStatus }),
          });
        } catch (err) {
          console.warn('Failed to sync status update to MongoDB:', err);
        }
      },

      updateOrderShipment: async (orderId, shipmentData) => {
        const before = get().orders.find((o) => o.id === orderId);
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId ? { ...o, shipment: { ...o.shipment, ...shipmentData } } : o
          ),
        }));
        const after = get().orders.find((o) => o.id === orderId);
        get().addAuditLog('UPDATE_SHIPMENT', 'ORDER', orderId, before?.shipment, after?.shipment);

        // Sync to MongoDB Atlas
        try {
          await fetch('/api/orders/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(get().currentAdmin?.token ? { Authorization: `Bearer ${get().currentAdmin.token}` } : {}) },
            body: JSON.stringify({ orderId, shipment: { ...before?.shipment, ...shipmentData } }),
          });
        } catch (err) {
          console.warn('Failed to sync shipment update to MongoDB:', err);
        }
      },

      updateOrderNotes: async (orderId, internalNotes) => {
        set((state) => ({
          orders: state.orders.map((o) => (o.id === orderId ? { ...o, internalNotes } : o)),
        }));
        get().addAuditLog('UPDATE_NOTES', 'ORDER', orderId, null, { internalNotes });

        // Sync to MongoDB Atlas
        try {
          await fetch('/api/orders/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(get().currentAdmin?.token ? { Authorization: `Bearer ${get().currentAdmin.token}` } : {}) },
            body: JSON.stringify({ orderId, internalNotes }),
          });
        } catch (err) {
          console.warn('Failed to sync notes to MongoDB:', err);
        }
      },

      cancelOrder: async (orderId, reason) => {
        const before = get().orders.find((o) => o.id === orderId);
        const updatedNotes = `${before?.internalNotes || ''}\n[CANCELLED]: ${reason}`.trim();
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  fulfillmentStatus: 'cancelled',
                  internalNotes: updatedNotes,
                }
              : o
          ),
        }));
        get().addAuditLog('CANCEL', 'ORDER', orderId, before, { reason });

        // Sync to MongoDB Atlas
        try {
          await fetch('/api/orders/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(get().currentAdmin?.token ? { Authorization: `Bearer ${get().currentAdmin.token}` } : {}) },
            body: JSON.stringify({ orderId, fulfillmentStatus: 'cancelled', internalNotes: updatedNotes }),
          });
        } catch (err) {
          console.warn('Failed to sync cancel to MongoDB:', err);
        }
      },

      issueRefund: (orderId, amountPaise, reason) => {
        const before = get().orders.find((o) => o.id === orderId);
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  paymentStatus: 'refunded',
                  internalNotes: `${o.internalNotes || ''}\n[REFUND ISSUED ₹${(amountPaise / 100).toFixed(2)}]: ${reason}`.trim(),
                }
              : o
          ),
        }));
        get().addAuditLog('REFUND', 'ORDER', orderId, before, { amountPaise, reason });
      },

      // RETURNS
      updateReturnStatus: (returnId, status, adminNotes) => {
        const before = get().returns.find((r) => r.id === returnId);
        set((state) => ({
          returns: state.returns.map((r) =>
            r.id === returnId ? { ...r, status, adminNotes: adminNotes || r.adminNotes } : r
          ),
        }));
        get().addAuditLog('UPDATE_RETURN', 'RETURN', returnId, before, { status, adminNotes });
      },

      // CUSTOMER MUTATIONS
      updateCustomerNotes: (customerId, notes, tags) => {
        const before = get().customers.find((c) => c.id === customerId);
        set((state) => ({
          customers: state.customers.map((c) =>
            c.id === customerId ? { ...c, notes, tags: tags || c.tags } : c
          ),
        }));
        get().addAuditLog('UPDATE_NOTES', 'CUSTOMER', customerId, before, { notes, tags });
      },

      // REVIEWS MUTATIONS
      updateReviewStatus: async (reviewId, status, reply) => {
        const before = get().reviews.find((r) => r.id === reviewId);
        set((state) => ({
          reviews: state.reviews.map((r) =>
            r.id === reviewId
              ? {
                  ...r,
                  status,
                  reply: reply !== undefined ? reply : r.reply,
                }
              : r
          ),
        }));
        get().addAuditLog('MODERATE', 'REVIEW', reviewId, before, { status, reply });
        broadcastSync('REVIEWS_UPDATED');
        try {
          await fetch('/api/reviews/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(get().currentAdmin?.token ? { Authorization: `Bearer ${get().currentAdmin.token}` } : {}) },
            body: JSON.stringify({ id: reviewId, status, reply }),
          });
        } catch (err) {
          console.warn('Failed to sync review update to MongoDB:', err);
        }
      },

      deleteReview: async (reviewId) => {
        const before = get().reviews.find((r) => r.id === reviewId);
        set((state) => ({
          reviews: state.reviews.filter((r) => r.id !== reviewId),
        }));
        get().addAuditLog('DELETE', 'REVIEW', reviewId, before, null);
        broadcastSync('REVIEWS_UPDATED');
        try {
          await fetch(`/api/reviews/update?id=${encodeURIComponent(reviewId)}`, {
            method: 'DELETE',
            headers: get().currentAdmin?.token ? { Authorization: `Bearer ${get().currentAdmin.token}` } : {},
          });
        } catch (err) {
          console.warn('Failed to delete review from MongoDB:', err);
        }
      },

      // MARKETING: COUPONS
      addCoupon: (coupon) => {
        const newCoupon = { ...coupon, id: coupon.id || `CPN-${Date.now()}`, usedCount: 0 };
        set((state) => ({ coupons: [newCoupon, ...state.coupons] }));
        get().addAuditLog('CREATE', 'COUPON', newCoupon.id, null, newCoupon);
        return newCoupon;
      },

      updateCoupon: (id, updates) => {
        const before = get().coupons.find((c) => c.id === id);
        set((state) => ({
          coupons: state.coupons.map((c) => (c.id === id ? { ...c, ...updates } : c)),
        }));
        const after = get().coupons.find((c) => c.id === id);
        get().addAuditLog('UPDATE', 'COUPON', id, before, after);
        return after;
      },

      deleteCoupon: (id) => {
        const before = get().coupons.find((c) => c.id === id);
        set((state) => ({ coupons: state.coupons.filter((c) => c.id !== id) }));
        get().addAuditLog('DELETE', 'COUPON', id, before, null);
      },

      // ANNOUNCEMENT BAR
      updateAnnouncement: (announcementData) => {
        const before = get().announcement;
        set({ announcement: { ...before, ...announcementData } });
        get().addAuditLog('UPDATE', 'ANNOUNCEMENT', 'BAR', before, announcementData);
      },

      // HOMEPAGE SECTIONS
      updateHomepageSections: async (sections) => {
        const before = get().homepageSections;
        set({ homepageSections: sections });
        get().addAuditLog('UPDATE', 'HOMEPAGE', 'SECTIONS', before, sections);
        broadcastSync('HOMEPAGE_UPDATED', { sections });
        try {
          await fetch('/api/settings/homepage', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(get().currentAdmin?.token ? { Authorization: `Bearer ${get().currentAdmin.token}` } : {}) },
            body: JSON.stringify({ sections }),
          });
        } catch (err) {
          console.warn('Failed to save homepage sections to MongoDB:', err);
        }
      },

      updateHomepageSectionById: (id, updates) => {
        set((state) => ({
          homepageSections: state.homepageSections.map((s) => (s.id === id ? { ...s, ...updates } : s)),
        }));
        get().addAuditLog('UPDATE', 'HOMEPAGE_SECTION', id, null, updates);
      },

      // POPUPS
      updatePopup: (id, updates) => {
        const before = get().popups.find((p) => p.id === id);
        set((state) => ({
          popups: state.popups.map((p) => (p.id === id ? { ...p, ...updates } : p)),
        }));
        const after = get().popups.find((p) => p.id === id);
        get().addAuditLog('UPDATE', 'POPUP', id, before, after);
      },

      // NEWSLETTER
      deleteNewsletter: (id) => {
        set((state) => ({ newsletters: state.newsletters.filter((n) => n.id !== id) }));
        get().addAuditLog('DELETE', 'NEWSLETTER', id, null, null);
      },

      // STATIC PAGES
      updatePage: (slug, updates) => {
        const before = get().pages.find((p) => p.slug === slug);
        set((state) => ({
          pages: state.pages.map((p) =>
            p.slug === slug ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
          ),
        }));
        const after = get().pages.find((p) => p.slug === slug);
        get().addAuditLog('UPDATE', 'PAGE', slug, before, after);
      },

      // TESTIMONIALS
      addTestimonial: (tst) => {
        const newTst = { ...tst, id: tst.id || `tst-${Date.now()}` };
        set((state) => ({ testimonials: [...state.testimonials, newTst] }));
        get().addAuditLog('CREATE', 'TESTIMONIAL', newTst.id, null, newTst);
        return newTst;
      },

      updateTestimonial: (id, updates) => {
        const before = get().testimonials.find((t) => t.id === id);
        set((state) => ({
          testimonials: state.testimonials.map((t) => (t.id === id ? { ...t, ...updates } : t)),
        }));
        get().addAuditLog('UPDATE', 'TESTIMONIAL', id, before, updates);
      },

      deleteTestimonial: (id) => {
        set((state) => ({ testimonials: state.testimonials.filter((t) => t.id !== id) }));
        get().addAuditLog('DELETE', 'TESTIMONIAL', id, null, null);
      },

      reorderTestimonials: (reordered) => {
        set({ testimonials: reordered });
        get().addAuditLog('REORDER', 'TESTIMONIAL', 'ALL', null, null);
      },

      // INSTAGRAM FEED
      updateInstagramFeed: (feed) => {
        set({ instagram: feed });
        get().addAuditLog('UPDATE', 'INSTAGRAM_FEED', 'ALL', null, feed);
      },

      // SHIPPING RULES & PINCODES
      updateShippingRules: (rules) => {
        set({ shippingRules: rules });
        get().addAuditLog('UPDATE', 'SHIPPING_RULES', 'ALL', null, rules);
      },

      updatePincodes: (pincodesConfig) => {
        set({ pincodes: pincodesConfig });
        get().addAuditLog('UPDATE', 'PINCODES', 'CONFIG', null, pincodesConfig);
      },

      // SETTINGS
      updateStoreSettings: async (settings) => {
        const before = get().storeSettings;
        set({ storeSettings: { ...before, ...settings } });
        get().addAuditLog('UPDATE', 'STORE_SETTINGS', 'CONFIG', before, settings);
        broadcastSync('STORE_SETTINGS_UPDATED', { settings });
        try {
          await fetch('/api/settings/store', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(get().currentAdmin?.token ? { Authorization: `Bearer ${get().currentAdmin.token}` } : {}) },
            body: JSON.stringify(settings),
          });
        } catch (err) {
          console.warn('Failed to save store settings to MongoDB:', err);
        }
      },

      updatePaymentSettings: (settings) => {
        const before = get().paymentSettings;
        set({ paymentSettings: { ...before, ...settings } });
        get().addAuditLog('UPDATE', 'PAYMENT_SETTINGS', 'CONFIG', before, settings);
      },

      updateEmailSettings: (settings) => {
        const before = get().emailSettings;
        set({ emailSettings: { ...before, ...settings } });
        get().addAuditLog('UPDATE', 'EMAIL_SETTINGS', 'CONFIG', before, settings);
      },

      updateSeoSettings: (settings) => {
        const before = get().seoSettings;
        set({ seoSettings: { ...before, ...settings } });
        get().addAuditLog('UPDATE', 'SEO_SETTINGS', 'CONFIG', before, settings);
      },

      // USERS
      addUser: (user) => {
        const newUser = {
          ...user,
          id: `usr-admin-${Date.now()}`,
          status: 'active',
          lastLogin: 'Never',
        };
        set((state) => ({ users: [...state.users, newUser] }));
        get().addAuditLog('INVITE', 'USER', newUser.id, null, newUser);
        return newUser;
      },

      updateUserRole: (id, role) => {
        const before = get().users.find((u) => u.id === id);
        set((state) => ({
          users: state.users.map((u) => (u.id === id ? { ...u, role } : u)),
        }));
        get().addAuditLog('UPDATE_ROLE', 'USER', id, before, { role });
      },

      toggleUserStatus: (id) => {
        const target = get().users.find((u) => u.id === id);
        if (!target) return;
        const newStatus = target.status === 'active' ? 'inactive' : 'active';
        set((state) => ({
          users: state.users.map((u) => (u.id === id ? { ...u, status: newStatus } : u)),
        }));
        get().addAuditLog('TOGGLE_STATUS', 'USER', id, { status: target.status }, { status: newStatus });
      },

      deleteUser: (id) => {
        const target = get().users.find((u) => u.id === id);
        // Guard: Prevent deleting last SUPER_ADMIN
        const superAdmins = get().users.filter((u) => u.role === 'SUPER_ADMIN');
        if (target?.role === 'SUPER_ADMIN' && superAdmins.length <= 1) {
          throw new Error('Cannot delete the only remaining Super Admin');
        }
        set((state) => ({ users: state.users.filter((u) => u.id !== id) }));
        get().addAuditLog('DELETE', 'USER', id, target, null);
      },

      // Reset CMS to defaults
      resetToDefaults: () => {
        set({
          products: INITIAL_PRODUCTS,
          categories: INITIAL_CATEGORIES,
          orders: INITIAL_ORDERS,
          returns: INITIAL_RETURNS,
          customers: INITIAL_CUSTOMERS,
          reviews: INITIAL_REVIEWS,
          coupons: INITIAL_COUPONS,
          announcement: INITIAL_ANNOUNCEMENT,
          homepageSections: INITIAL_HOMEPAGE_SECTIONS,
          popups: INITIAL_POPUPS,
          newsletters: INITIAL_NEWSLETTERS,
          pages: INITIAL_PAGES,
          testimonials: INITIAL_TESTIMONIALS,
          instagram: INITIAL_INSTAGRAM,
          shippingRules: INITIAL_SHIPPING_RULES,
          pincodes: INITIAL_PINCODES,
          storeSettings: INITIAL_STORE_SETTINGS,
          paymentSettings: INITIAL_PAYMENT_SETTINGS,
          emailSettings: INITIAL_EMAIL_SETTINGS,
          seoSettings: INITIAL_SEO_SETTINGS,
          users: INITIAL_USERS,
          auditLogs: INITIAL_AUDIT_LOGS,
        });
      }
    }),
    {
      name: 'zewar-cms-v3',
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        currentAdmin: state.currentAdmin,
        isSidebarCollapsed: state.isSidebarCollapsed,
        storeSettings: state.storeSettings,
        seoSettings: state.seoSettings,
        shippingRules: state.shippingRules,
        pincodes: state.pincodes,
        announcement: state.announcement,
        popups: state.popups,
        pages: state.pages,
        testimonials: state.testimonials,
        instagram: state.instagram,
        homepageSections: state.homepageSections,
      }),
    }
  )
);
