import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { BRAND } from '../lib/brand';
import { useCmsStore } from '../admin/lib/cmsStore';

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [
        // Seed with items matching the mockup demonstration
        {
          id: "prod-1",
          slug: "pearl-bloom-earrings",
          name: "Pearl Bloom Earrings",
          pricePaise: 149900,
          compareAtPricePaise: 199900,
          image: "/images/pearl-bloom-earrings.jpg",
          quantity: 1,
          variant: "Gold / Pearl",
          maxStock: 14,
        },
        {
          id: "prod-3",
          slug: "floral-kundan-bracelet",
          name: "Floral Kundan Bracelet",
          pricePaise: 199900,
          compareAtPricePaise: 259900,
          image: "/images/floral-kundan-bracelet.jpg",
          quantity: 1,
          variant: "Size 2.6 (Medium)",
          maxStock: 11,
        }
      ],
      appliedCoupon: null,
      couponDiscountPercent: 0,

      addItem: (product, quantity = 1, variant = "Standard") => {
        set((state) => {
          const existingIndex = state.items.findIndex(
            (item) => item.id === product.id && item.variant === variant
          );

          if (existingIndex > -1) {
            const updated = [...state.items];
            const newQty = Math.min(
              updated[existingIndex].quantity + quantity,
              product.stock || 20
            );
            updated[existingIndex] = {
              ...updated[existingIndex],
              quantity: newQty,
            };
            return { items: updated };
          }

          return {
            items: [
              ...state.items,
              {
                id: product.id,
                slug: product.slug,
                name: product.name,
                pricePaise: product.pricePaise,
                compareAtPricePaise: product.compareAtPricePaise || product.pricePaise,
                image: product.images?.[0] || "/images/pearl-bloom-earrings.jpg",
                quantity: Math.min(quantity, product.stock || 20),
                variant: variant,
                maxStock: product.stock || 20,
              },
            ],
          };
        });
      },

      removeItem: (id, variant) => {
        set((state) => ({
          items: state.items.filter(
            (item) => !(item.id === id && (!variant || item.variant === variant))
          ),
        }));
      },

      updateQuantity: (id, quantity, variant) => {
        if (quantity <= 0) {
          get().removeItem(id, variant);
          return;
        }

        set((state) => ({
          items: state.items.map((item) => {
            if (item.id === id && (!variant || item.variant === variant)) {
              const safeQty = Math.min(quantity, item.maxStock || 20);
              return { ...item, quantity: safeQty };
            }
            return item;
          }),
        }));
      },

      clearCart: () =>
        set({
          items: [],
          appliedCoupon: null,
          couponDiscountPercent: 0,
          couponFlatDiscountPaise: 0,
        }),

      applyCoupon: (code) => {
        const cleanCode = code?.trim().toUpperCase();
        if (!cleanCode) return { success: false, message: 'Please enter a coupon code.' };

        const subtotal = get().getSubtotalPaise();
        const activeCoupons = useCmsStore.getState().coupons || [];
        const match = activeCoupons.find(
          (c) => c.code?.toUpperCase() === cleanCode && c.status === 'active'
        );

        if (match) {
          if (match.minOrderPaise && subtotal < match.minOrderPaise) {
            return {
              success: false,
              message: `Minimum order value for ${cleanCode} is ₹${(match.minOrderPaise / 100).toLocaleString('en-IN')}`,
            };
          }

          let discountPct = 0;
          let flatDiscountPaise = 0;

          if (match.type === 'percent') {
            discountPct = match.value;
          } else if (match.type === 'fixed') {
            flatDiscountPaise = match.value;
            discountPct = subtotal > 0 ? Math.round((match.value / subtotal) * 100) : 0;
          }

          set({
            appliedCoupon: cleanCode,
            couponDiscountPercent: discountPct,
            couponFlatDiscountPaise: flatDiscountPaise,
          });
          return {
            success: true,
            message: `Coupon ${cleanCode} applied! (${match.type === 'percent' ? match.value + '% off' : '₹' + (match.value / 100) + ' off'})`,
          };
        }

        // Fallbacks for default coupons
        if (cleanCode === 'ZEWAR10' || cleanCode === 'DIWALI10' || cleanCode === 'WELCOME10') {
          set({ appliedCoupon: cleanCode, couponDiscountPercent: 10, couponFlatDiscountPaise: 0 });
          return { success: true, message: '10% festive discount applied!' };
        } else if (cleanCode === 'ROYAL15' || cleanCode === 'DIWALI15') {
          set({ appliedCoupon: cleanCode, couponDiscountPercent: 15, couponFlatDiscountPaise: 0 });
          return { success: true, message: '15% Royal festive discount applied!' };
        } else if (cleanCode === 'FIRST500') {
          set({ appliedCoupon: 'FIRST500', couponDiscountPercent: 12, couponFlatDiscountPaise: 0 });
          return { success: true, message: 'First order discount applied!' };
        }

        return { success: false, message: 'Invalid coupon code. Try WELCOME10 or DIWALI10' };
      },

      removeCoupon: () =>
        set({
          appliedCoupon: null,
          couponDiscountPercent: 0,
          couponFlatDiscountPaise: 0,
        }),

      // Calculators
      getSubtotalPaise: () => {
        return get().items.reduce(
          (acc, item) => acc + item.pricePaise * item.quantity,
          0
        );
      },

      getDiscountPaise: () => {
        const subtotal = get().getSubtotalPaise();
        const flat = get().couponFlatDiscountPaise || 0;
        if (flat > 0) return Math.min(flat, subtotal);
        const percent = get().couponDiscountPercent || 0;
        if (percent <= 0) return 0;
        return Math.round((subtotal * percent) / 100);
      },

      getShippingPaise: () => {
        const subtotal = get().getSubtotalPaise();
        if (subtotal === 0) return 0;
        if (subtotal >= BRAND.freeShippingThresholdPaise) return 0;
        return BRAND.flatShippingFeePaise;
      },

      getTotalPaise: () => {
        const subtotal = get().getSubtotalPaise();
        const discount = get().getDiscountPaise();
        const shipping = get().getShippingPaise();
        return Math.max(0, subtotal - discount + shipping);
      },

      getItemCount: () => {
        return get().items.reduce((acc, item) => acc + item.quantity, 0);
      },
    }),
    {
      name: 'zewar-cart-v1',
    }
  )
);
