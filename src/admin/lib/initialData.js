import { BRAND } from '../../lib/brand.js';

export const INITIAL_PRODUCTS = [];

export const INITIAL_CATEGORIES = [];

export const INITIAL_ORDERS = [];

export const INITIAL_RETURNS = [];

export const INITIAL_CUSTOMERS = [];

export const INITIAL_REVIEWS = [];

export const INITIAL_COUPONS = [];

export const INITIAL_ANNOUNCEMENT = {
  message: BRAND.announcement,
  link: "/shop",
  linkText: "Shop Collection",
  backgroundColor: "#FAF7F0",
  textColor: "#30251F",
  dismissible: true,
  active: true,
  startDate: "2026-01-01",
  endDate: "2027-12-31",
};

export const INITIAL_HOMEPAGE_SECTIONS = [
  {
    id: "sec-hero",
    type: "hero",
    title: "Hero Showcase",
    enabled: true,
    order: 1,
    headline: BRAND.tagline,
    subheadline: BRAND.subTagline,
    ctaPrimaryText: "Shop Now",
    ctaPrimaryUrl: "/shop",
    ctaSecondaryText: "Explore Collections",
    ctaSecondaryUrl: "#collections",
    backgroundImage: "",
    alignment: "left",
  },
  {
    id: "sec-trust",
    type: "trust_bar",
    title: "4-Pillar Trust Bar",
    enabled: true,
    order: 2,
  },
  {
    id: "sec-bestsellers",
    type: "bestsellers",
    title: "Bestsellers Grid",
    enabled: true,
    order: 3,
    mode: "auto",
    productIds: [],
  },
  {
    id: "sec-story",
    type: "story",
    title: "Brand Story & Heritage",
    enabled: true,
    order: 4,
    headline: "More Than Just Jewellery, It's an Emotion",
    storyImage: "",
  },
  {
    id: "sec-categories",
    type: "categories",
    title: "Featured Categories",
    enabled: true,
    order: 5,
  },
  {
    id: "sec-testimonials",
    type: "testimonials",
    title: "Patron Testimonials",
    enabled: true,
    order: 6,
  },
  {
    id: "sec-instagram",
    type: "instagram",
    title: "Instagram Feed",
    enabled: true,
    order: 7,
  },
  {
    id: "sec-newsletter",
    type: "newsletter",
    title: "Newsletter Signup",
    enabled: true,
    order: 8,
  }
];

export const INITIAL_POPUPS = [
  {
    id: "pop-welcome",
    name: "Welcome First Order Discount",
    type: "welcome",
    enabled: false,
    triggerType: "time_delay",
    delaySeconds: 5,
    headline: "Enjoy 10% Off Your First Heirloom",
    body: "Subscribe to receive private salon invitations, new collection drops, and exclusive updates.",
    ctaText: "Explore Collection",
    ctaLink: "/shop",
    codeToReveal: "",
    frequency: "once_per_session",
    image: "",
    version: 1,
  },
  {
    id: "pop-exit",
    name: "Exit Intent Cart Reminder",
    type: "exit_intent",
    enabled: false,
    triggerType: "exit_intent",
    delaySeconds: 0,
    headline: "Wait! Don't leave your jewels behind",
    body: "Complete your order now to enjoy complimentary Pan-India courier packaging.",
    ctaText: "Return to Cart",
    ctaLink: "/cart",
    codeToReveal: "",
    frequency: "once_per_user",
    image: "",
    version: 1,
  }
];

export const INITIAL_NEWSLETTERS = [];

export const INITIAL_PAGES = [
  {
    slug: "about",
    title: "Our Story & Artistry",
    content: `<h2>The Heart of Zewar by Khushboo</h2><p>Born from a deep reverence for ancestral Indian jewellery craftsmanship, Zewar by Khushboo brings timeless heirlooms to the contemporary woman. Every piece is handcrafted with care and devotion.</p>`,
    metaTitle: "Our Story | Zewar by Khushboo Handcrafted Jewellery",
    metaDescription: "Learn about Zewar by Khushboo handcrafted jewellery.",
    published: true,
    updatedAt: new Date().toISOString().split('T')[0],
  },
  {
    slug: "faq",
    title: "Frequently Asked Questions",
    content: `<h2>Jewellery Care & Orders</h2><p><strong>1. How do I care for my handcrafted jewellery?</strong><br>Store your jewelry in a dry keepsake box. Avoid direct contact with perfumes, lotions, or water.</p><p><strong>2. How long does shipping take?</strong><br>We dispatch within 24-48 business hours. Delivery typically takes 4-6 business days across India.</p>`,
    metaTitle: "FAQs | Zewar by Khushboo",
    metaDescription: "Common questions regarding delivery, sizing, and care.",
    published: true,
    updatedAt: new Date().toISOString().split('T')[0],
  },
  {
    slug: "shipping",
    title: "Shipping & Delivery Policy",
    content: `<h2>Pan-India Shipping Policy</h2><p>We take pride in the safe transit of your heirlooms. All orders are carefully packed and dispatched across India.</p>`,
    metaTitle: "Shipping Policy | Zewar by Khushboo",
    metaDescription: "Pan-India delivery timelines and shipping policies.",
    published: true,
    updatedAt: new Date().toISOString().split('T')[0],
  },
  {
    slug: "returns",
    title: "Returns & Exchange Policy",
    content: `<h2>Hassle-Free 7-Day Exchange</h2><p>If you receive a damaged piece or incorrect size, contact us within 7 days of delivery for an exchange or store credit.</p>`,
    metaTitle: "Returns & Exchanges | Zewar",
    metaDescription: "Our simple 7-day exchange process for handcrafted jewelry.",
    published: true,
    updatedAt: new Date().toISOString().split('T')[0],
  }
];

export const INITIAL_TESTIMONIALS = [];

export const INITIAL_INSTAGRAM = [];

export const INITIAL_SHIPPING_RULES = [
  {
    id: "ship-1",
    name: "Free Shipping Above ₹999",
    condition: "order_total_min",
    conditionValue: 99900,
    action: "free",
    value: 0,
    active: true,
    priority: 1,
  },
  {
    id: "ship-2",
    name: "Standard Flat Rate",
    condition: "order_total_below",
    conditionValue: 99900,
    action: "flat_rate",
    value: 9900,
    active: true,
    priority: 2,
  }
];

export const INITIAL_PINCODES = {
  mode: "all_india",
  serviceableList: [],
  blacklistedList: [],
  estimatedDays: {
    metro: "2-3 business days",
    nonMetro: "4-6 business days",
  }
};

export const INITIAL_STORE_SETTINGS = {
  brandName: BRAND.name,
  tagline: BRAND.tagline,
  subTagline: BRAND.subTagline,
  logoUrl: "/images/logo.png",
  faviconUrl: "/logo.png",
  contactEmail: BRAND.contactEmail,
  phone: "",
  whatsapp: "",
  address: "",
  instagramUrl: BRAND.instagramUrl,
  facebookUrl: "",
  pinterestUrl: "",
  currency: "INR",
  locale: "en-IN",
};

export const INITIAL_PAYMENT_SETTINGS = {
  razorpayKeyId: "",
  razorpayKeySecretMasked: "",
  webhookSecretMasked: "",
  isTestMode: false,
  upiId: "",
  codEnabled: true,
  codMinOrderPaise: 50000,
  codMaxOrderPaise: 1000000,
};

export const INITIAL_EMAIL_SETTINGS = {
  provider: "Gmail SMTP",
  apiKeyMasked: "",
  fromName: "Zewar by Khushboo",
  fromEmail: "",
  replyTo: "",
  orderConfirmationTemplate: "order_confirmation_v2",
  orderShippedTemplate: "order_shipped_v2",
  welcomeTemplate: "welcome_discount_v1",
};

export const INITIAL_SEO_SETTINGS = {
  defaultTitlePattern: "%s | Zewar by Khushboo — Luxury Handcrafted Jewellery",
  defaultDescription: "Discover exquisite Indian heirloom jewellery, polki chokers, freshwater pearl earrings, and regal meenakari crafted by master artisans.",
  defaultOgImage: "",
  googleAnalyticsId: "",
  metaPixelId: "",
  robotsTxt: `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /checkout/`,
};

export const INITIAL_USERS = [
  {
    id: "usr-admin-1",
    name: "Khushboo Shah",
    email: "khushboo@zewar.com",
    role: "SUPER_ADMIN",
    status: "active",
    lastLogin: new Date().toISOString(),
  }
];

export const INITIAL_AUDIT_LOGS = [];
