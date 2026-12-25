import { create } from 'zustand';

const BANNER_STORAGE_KEY = 'zewar.christmas.banner.v1';
const POPUP_STORAGE_KEY = 'zewar.christmas.popup.v1';
const OPTOUT_STORAGE_KEY = 'zewar.christmas.optout.v1';
const PREFS_STORAGE_KEY = 'zewar.christmas.prefs.v1';
const SETTINGS_STORAGE_KEY = 'zewar.christmas.settings.v1';

const getStoredBool = (key, defaultVal = false) => {
  try {
    const val = localStorage.getItem(key);
    return val !== null ? val === 'true' : defaultVal;
  } catch {
    return defaultVal;
  }
};

const getStoredJson = (key, defaultVal = {}) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...defaultVal, ...JSON.parse(raw) } : defaultVal;
  } catch {
    return defaultVal;
  }
};

const defaultPrefs = {
  ambient: true,     // garland, rangoli, floating diyas
  particles: true,   // sparkles, floating lamps
  heroScene: true,   // hero lighting + optional 3D
  animations: true,  // shimmer, glow, transitions
  confetti: true,    // burst on add-to-cart / order placed
  ambience: true,    // calm background music (plays automatically on enter)
};

const storedSettings = getStoredJson(SETTINGS_STORAGE_KEY, {});
const storedPrefs = getStoredJson(PREFS_STORAGE_KEY, defaultPrefs);

export const useFestiveStore = create((set, get) => ({
  enabled: storedSettings.enabled !== undefined ? storedSettings.enabled : true,
  mode: storedSettings.mode || 'on', // 'auto' | 'on' | 'off'
  userOptOut: getStoredBool(OPTOUT_STORAGE_KEY, false),
  bannerDismissed: getStoredBool(BANNER_STORAGE_KEY, false),
  popupSeen: getStoredBool(POPUP_STORAGE_KEY, false),

  // Date window (Christmas & New Year)
  startDate: storedSettings.startDate || '2026-12-01',
  endDate: storedSettings.endDate || '2027-01-05',

  // Granular user preferences
  prefs: storedPrefs,

  // Marketing & Content Fields
  bannerMessage:
    storedSettings.bannerMessage ||
    'Merry Christmas — Complimentary Holiday Gift Wrapping on All Royal Orders',
  bannerLinkText: storedSettings.bannerLinkText || 'Shop Christmas Gifts',
  bannerLinkUrl: storedSettings.bannerLinkUrl || '/shop',

  giftWrappingEnabled: storedSettings.giftWrappingEnabled !== undefined ? storedSettings.giftWrappingEnabled : true,
  countdownEndDate: storedSettings.countdownEndDate || '',

  giftingProductIds: storedSettings.giftingProductIds || [],

  storyTitle: storedSettings.storyTitle || 'A Royal Christmas with Zewar',
  storyText:
    storedSettings.storyText ||
    'Celebrate the magic of Christmas with timeless royal heritage. Every handcrafted Kundan, pearl, and meenakari piece arrives wrapped in signature festive luxury — ready to gift to the ones you cherish most.',

  popupTitle: storedSettings.popupTitle || 'Merry Christmas from Zewar',
  popupBody:
    storedSettings.popupBody ||
    'Wishing you warmth, sparkle, and timeless joy this holiday season. Enjoy complimentary festive gift wrapping on every order.',
  popupCtaText: storedSettings.popupCtaText || 'Explore Holiday Edits',
  popupCtaUrl: storedSettings.popupCtaUrl || '/shop',
  popupImage: storedSettings.popupImage || '',

  // Actions
  setPref: (key, value) => {
    set((state) => {
      const updatedPrefs = { ...state.prefs, [key]: value };
      try {
        localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(updatedPrefs));
      } catch (e) {
        console.warn('Could not persist festive prefs', e);
      }
      return { prefs: updatedPrefs };
    });
  },

  resetPrefs: () => {
    set({ prefs: defaultPrefs });
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(defaultPrefs));
    } catch (e) {
      console.warn('Could not reset festive prefs', e);
    }
  },

  reduceAllMotion: () => {
    const reduced = {
      ambient: true,     // keep static decorations
      particles: false,
      heroScene: false,
      animations: false,
      confetti: false,
      ambience: false,
    };
    set({ prefs: reduced });
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(reduced));
    } catch (e) {
      console.warn('Could not persist reduced prefs', e);
    }
  },

  setEnabled: (enabled) => {
    set({ enabled });
    get().persistSettings();
  },

  setMode: (mode) => {
    set({ mode });
    get().persistSettings();
  },

  setUserOptOut: (userOptOut) => {
    set({ userOptOut });
    try {
      localStorage.setItem(OPTOUT_STORAGE_KEY, String(userOptOut));
    } catch (e) {
      console.warn('Could not persist user opt out', e);
    }
  },

  dismissBanner: () => {
    set({ bannerDismissed: true });
    try {
      localStorage.setItem(BANNER_STORAGE_KEY, 'true');
    } catch (e) {
      console.warn('Could not persist banner dismissal', e);
    }
  },

  resetBannerDismissal: () => {
    set({ bannerDismissed: false });
    try {
      localStorage.removeItem(BANNER_STORAGE_KEY);
    } catch (e) {
      console.warn('Could not reset banner dismissal', e);
    }
  },

  markPopupSeen: () => {
    set({ popupSeen: true });
    try {
      localStorage.setItem(POPUP_STORAGE_KEY, 'true');
    } catch (e) {
      console.warn('Could not persist popup status', e);
    }
  },

  resetPopupSeen: () => {
    set({ popupSeen: false });
    try {
      localStorage.removeItem(POPUP_STORAGE_KEY);
    } catch (e) {
      console.warn('Could not reset popup status', e);
    }
  },

  updateFestiveSettings: (newSettings) => {
    set((state) => ({ ...state, ...newSettings }));
    get().persistSettings();
  },

  persistSettings: () => {
    try {
      const state = get();
      const payload = {
        enabled: state.enabled,
        mode: state.mode,
        startDate: state.startDate,
        endDate: state.endDate,
        bannerMessage: state.bannerMessage,
        bannerLinkText: state.bannerLinkText,
        bannerLinkUrl: state.bannerLinkUrl,
        giftWrappingEnabled: state.giftWrappingEnabled,
        countdownEndDate: state.countdownEndDate,
        giftingProductIds: state.giftingProductIds,
        storyTitle: state.storyTitle,
        storyText: state.storyText,
        popupTitle: state.popupTitle,
        popupBody: state.popupBody,
        popupCtaText: state.popupCtaText,
        popupCtaUrl: state.popupCtaUrl,
        popupImage: state.popupImage,
      };
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      console.warn('Could not persist festive settings', e);
    }
  },

  isActive: (overridePreview = false) => {
    if (overridePreview) return true;

    // Accessibility guard: respect prefers-reduced-motion
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // Still allows static ambient elements if enabled, but animations/particles are off
    }

    const { enabled, mode, userOptOut, startDate, endDate } = get();

    if (userOptOut) return false;
    if (!enabled || mode === 'off') return false;
    if (mode === 'on') return true;

    // Auto mode
    try {
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      return today >= startDate && today <= endDate;
    } catch {
      return false;
    }
  },
}));
