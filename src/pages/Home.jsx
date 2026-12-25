import React from 'react';
import { SeoMeta } from '../components/seo/SeoMeta';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Heart, Sparkles, ShieldCheck, Truck, Star, Gem } from 'lucide-react';
import { InstagramIcon } from '../components/ui/Icons';
import { ProductCard } from '../components/product/ProductCard';
import { useCmsStore } from '../admin/lib/cmsStore';
import { BRAND } from '../lib/brand';
import { SparkleLayer } from '../components/festive/SparkleLayer';
import { DiyaDivider } from '../components/festive/DiyaDivider';
import { GlowBorder } from '../components/festive/GlowBorder';
import { DiwaliHeroScene } from '../components/festive/hero/DiwaliHeroScene';
import { FestiveHeadline } from '../components/festive/hero/FestiveHeadline';
import { DiwaliCollectionBanner } from '../components/festive/sections/DiwaliCollectionBanner';
import { DiwaliGifting } from '../components/festive/sections/DiwaliGifting';
import { DiwaliCountdown } from '../components/festive/sections/DiwaliCountdown';
import { DiwaliStory } from '../components/festive/sections/DiwaliStory';

const DiyaScene3D = React.lazy(() =>
  import('../components/festive/hero/DiyaScene3D').then((m) => ({ default: m.DiyaScene3D }))
);

export const Home = () => {
  const navigate = useNavigate();
  const products = useCmsStore((s) => s.products);
  const categories = useCmsStore((s) => s.categories);
  const homepageSections = useCmsStore((s) => s.homepageSections);
  const storeSettings = useCmsStore((s) => s.storeSettings);
  const testimonials = useCmsStore((s) => s.testimonials);
  const instagram = useCmsStore((s) => s.instagram);
  const fetchProducts = useCmsStore((s) => s.fetchProducts);
  const fetchCategories = useCmsStore((s) => s.fetchCategories);
  const fetchHomepageSections = useCmsStore((s) => s.fetchHomepageSections);
  const fetchStoreSettings = useCmsStore((s) => s.fetchStoreSettings);

  const [liveIgPosts, setLiveIgPosts] = React.useState([]);

  React.useEffect(() => {
    fetchProducts(true);
    fetchCategories();
    fetchHomepageSections();
    fetchStoreSettings();

    fetch('/api/instagram/feed')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && Array.isArray(data.posts)) {
          setLiveIgPosts(data.posts);
        }
      })
      .catch(() => {});

    if (typeof window !== 'undefined' && window.BroadcastChannel) {
      try {
        const chan = new BroadcastChannel('zewar_store_sync');
        chan.onmessage = (e) => {
          if (e.data?.type === 'HOMEPAGE_UPDATED') {
            fetchHomepageSections();
          }
          if (e.data?.type === 'STORE_SETTINGS_UPDATED') {
            fetchStoreSettings();
          }
          if (e.data?.type === 'CATALOG_UPDATED' || e.data?.type === 'INVENTORY_UPDATED') {
            fetchProducts(true);
            fetchCategories();
          }
        };
        return () => chan.close();
      } catch (err) {
        console.warn('BroadcastChannel error in Home:', err);
      }
    }
  }, [fetchProducts, fetchCategories, fetchHomepageSections, fetchStoreSettings]);

  const activeProducts = products || [];
  const activeCategories = categories || [];
  const publishedTestimonials = (testimonials || []).filter((t) => t.published);
  const manualInstagram = (instagram || []).filter((item) => item.active && item.imageUrl);
  const activeInstagram =
    manualInstagram.length > 0
      ? manualInstagram
      : liveIgPosts.length > 0
      ? liveIgPosts
      : activeProducts
          .filter((p) => p.status !== 'archived' && p.status !== 'draft' && ((Array.isArray(p.images) && p.images[0]) || p.image))
          .slice(0, 4)
          .map((p) => ({
            id: `ig-fallback-${p.id}`,
            imageUrl: (Array.isArray(p.images) && p.images[0]) || p.image,
            caption: p.name,
            postUrl: BRAND.instagramUrl,
          }));
  const bestSellers = activeProducts.filter((p) => p.isBestSeller && p.status !== 'archived' && p.status !== 'draft').slice(0, 4);

  // Dynamic Hero Section Config from Admin Homepage Editor
  const heroSection = (homepageSections || []).find((s) => s.type === 'hero' || s.id === 'sec-hero');
  const heroHeadline = heroSection?.headline || storeSettings?.tagline || 'Timeless Handcrafted Jewellery';
  const heroSubheadline =
    heroSection?.subheadline ||
    storeSettings?.subTagline ||
    'Each piece tells a story — of tradition, artistry and you. Discover curated Kundan, pearl, and meenakari heirlooms made to be cherished.';
  const heroPrimaryText = heroSection?.ctaPrimaryText || 'Shop Now';
  const heroPrimaryLink = heroSection?.ctaPrimaryUrl || '/shop';
  const heroSecondaryText = heroSection?.ctaSecondaryText || 'Explore Collections';
  const heroSecondaryLink = heroSection?.ctaSecondaryUrl || '#collections';
  const heroImage = heroSection?.backgroundImage || '';

  // Dynamic Story Section Config
  const storySection = (homepageSections || []).find((s) => s.type === 'story' || s.id === 'sec-story');
  const storyHeadline = storySection?.headline || "More Than Just Jewellery, It's an Emotion";
  const storyImage = storySection?.storyImage || '';

  return (
    <div className="space-y-10 sm:space-y-24 pb-12 sm:pb-16">
      <SeoMeta
        title="Zewar by Khushboo | Royal Heritage Rajputana Jewellery"
        description="Shop handcrafted royal heritage Rajputana jewellery — Kundan bridal chokers, pearl necklace sets, meenakari earrings & statement jhumkas by Zewar by Khushboo."
        path="/"
      />
      
      {/* 1. HERO SECTION */}
      {/* Mobile-only bespoke editorial hero */}
      <section className="sm:hidden relative w-full overflow-hidden bg-[#1D130F]">
        <div className="relative w-full aspect-[4/5] max-h-[540px]">
          {heroImage ? (
            <img
              src={heroImage}
              alt="Zewar Handcrafted Jewellery"
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#2B1E19] via-[#3A2820] to-[#1F1511] flex items-center justify-center">
              <Gem className="w-10 h-10 text-champagne/60" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#160E0B]/95 via-[#160E0B]/45 to-transparent pointer-events-none" />

          <div className="absolute inset-x-0 bottom-0 px-5 pb-6 pt-12 space-y-3">
            <p className="text-[10px] uppercase tracking-[0.22em] text-champagne font-medium">
              Heirloom Indian Craftsmanship
            </p>
            <h1 className="font-serif text-[2rem] leading-[1.12] text-[#FAF7F0] font-normal tracking-tight">
              <FestiveHeadline>{heroHeadline}</FestiveHeadline>
            </h1>
            <p className="font-sans text-xs text-[#FAF7F0]/80 leading-relaxed line-clamp-2 max-w-xs">
              {heroSubheadline}
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <Link
                to={heroPrimaryLink}
                className="flex items-center justify-center gap-1.5 py-3 bg-[#FAF7F0] text-[#241813] text-[11px] uppercase tracking-[0.16em] font-semibold"
              >
                <span>{heroPrimaryText}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <a
                href={heroSecondaryLink}
                className="flex items-center justify-center py-3 border border-[#FAF7F0]/45 text-[#FAF7F0] text-[11px] uppercase tracking-[0.16em] font-medium backdrop-blur-[2px]"
              >
                <span>Collections</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Desktop / Tablet Hero (unchanged) */}
      <section className="hidden sm:block relative pt-8 overflow-hidden">
        <DiwaliHeroScene>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              
              {/* Left Hero Content (6 cols) */}
              <div className="lg:col-span-6 space-y-6 sm:space-y-8 text-left py-4 sm:py-8">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-sand/60 border border-sand-border/80 rounded-full text-espresso text-[11px] tracking-wider uppercase font-semibold">
                    <Sparkles className="w-3.5 h-3.5 text-champagne" />
                    <span>Heirloom Indian Craftsmanship</span>
                  </div>
                  {/* Subtle 3D Diya beside badge on high-tier devices */}
                  <div className="hidden sm:block">
                    <React.Suspense fallback={null}>
                      <DiyaScene3D size={44} />
                    </React.Suspense>
                  </div>
                </div>

                <div className="space-y-3 sm:space-y-4">
                  <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-espresso font-medium leading-[1.15] tracking-tight">
                    <FestiveHeadline>{heroHeadline}</FestiveHeadline>
                  </h1>
                <p className="font-sans text-sm sm:text-base text-espresso/75 leading-relaxed max-w-lg">
                  {heroSubheadline}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-2">
                <Link
                  to={heroPrimaryLink}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-espresso text-ivory text-xs uppercase tracking-widest font-semibold rounded-[2px] hover:bg-espresso-light transition-all duration-300 shadow-sm hover:translate-x-0.5"
                >
                  <span>{heroPrimaryText}</span>
                  <ArrowRight className="w-4 h-4 text-champagne" />
                </Link>
                <a
                  href={heroSecondaryLink}
                  className="inline-flex items-center gap-2 px-6 py-3.5 border border-espresso/30 text-espresso text-xs uppercase tracking-widest font-medium rounded-[2px] hover:border-espresso hover:bg-espresso/5 transition-all duration-300"
                >
                  <span>{heroSecondaryText}</span>
                </a>
              </div>
            </div>

            {/* Right Hero Image (6 cols) */}
            <div className="lg:col-span-6 relative">
              <div className="relative aspect-[4/3] sm:aspect-[4/3] rounded-[4px] overflow-hidden shadow-2xl border border-sand-border bg-gradient-to-br from-[#2B1E19] via-[#3A2820] to-[#1F1511] flex items-center justify-center">
                {heroImage ? (
                  <>
                    <img
                      src={heroImage}
                      alt="Zewar Handcrafted Jewellery"
                      className="w-full h-full object-cover object-center transform hover:scale-105 transition-transform duration-1000 ease-out"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-espresso/20 via-transparent to-transparent pointer-events-none" />
                  </>
                ) : (
                  <div className="text-center p-8 space-y-4">
                    <div className="w-16 h-16 mx-auto rounded-full bg-champagne/15 border border-champagne/40 flex items-center justify-center text-champagne">
                      <Gem className="w-8 h-8" />
                    </div>
                    <p className="font-serif text-xl sm:text-2xl text-[#FAF7F0] tracking-wide">
                      Zewar by Khushboo
                    </p>
                    <p className="text-xs uppercase tracking-[0.25em] text-champagne">
                      Handcrafted Heirloom Atelier
                    </p>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
        </DiwaliHeroScene>
      </section>

      {/* Seasonal Countdown Window (only renders if configured & active) */}
      <DiwaliCountdown />

      {/* 2. TRUST INDICATORS BAR */}
      <section className="border-y border-sand-border bg-[#F8F4EC]/80 py-4 sm:py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
            
            <div className="flex flex-row sm:flex-col items-center justify-start sm:justify-center gap-2.5 sm:gap-0 sm:space-y-1.5 py-1.5 px-1 sm:p-2 text-left sm:text-center">
              <div className="sm:w-10 sm:h-10 sm:rounded-full sm:bg-sand/60 flex items-center justify-center text-champagne-dark shrink-0 sm:mb-1">
                <Heart className="w-4 h-4 sm:w-5 sm:h-5 fill-champagne/20" />
              </div>
              <div>
                <h4 className="text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest font-semibold sm:font-bold text-espresso">Handmade</h4>
                <p className="text-[10px] sm:text-[11px] text-espresso/60 font-sans">with Love</p>
              </div>
            </div>

            <div className="flex flex-row sm:flex-col items-center justify-start sm:justify-center gap-2.5 sm:gap-0 sm:space-y-1.5 py-1.5 px-1 sm:p-2 text-left sm:text-center">
              <div className="sm:w-10 sm:h-10 sm:rounded-full sm:bg-sand/60 flex items-center justify-center text-champagne-dark shrink-0 sm:mb-1">
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h4 className="text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest font-semibold sm:font-bold text-espresso">Premium Quality</h4>
                <p className="text-[10px] sm:text-[11px] text-espresso/60 font-sans">Materials</p>
              </div>
            </div>

            <div className="flex flex-row sm:flex-col items-center justify-start sm:justify-center gap-2.5 sm:gap-0 sm:space-y-1.5 py-1.5 px-1 sm:p-2 text-left sm:text-center">
              <div className="sm:w-10 sm:h-10 sm:rounded-full sm:bg-sand/60 flex items-center justify-center text-champagne-dark shrink-0 sm:mb-1">
                <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h4 className="text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest font-semibold sm:font-bold text-espresso">Secure Payments</h4>
                <p className="text-[10px] sm:text-[11px] text-espresso/60 font-sans">UPI / Cards</p>
              </div>
            </div>

            <div className="flex flex-row sm:flex-col items-center justify-start sm:justify-center gap-2.5 sm:gap-0 sm:space-y-1.5 py-1.5 px-1 sm:p-2 text-left sm:text-center">
              <div className="sm:w-10 sm:h-10 sm:rounded-full sm:bg-sand/60 flex items-center justify-center text-champagne-dark shrink-0 sm:mb-1">
                <Truck className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h4 className="text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest font-semibold sm:font-bold text-espresso">Pan India Shipping</h4>
                <p className="text-[10px] sm:text-[11px] text-espresso/60 font-sans">5-7 Days</p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 3. BEST SELLERS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8 sm:mb-10">
          <div>
            <span className="eyebrow text-champagne-dark">Customer Favorites</span>
            <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-medium text-espresso mt-1">
              Best Sellers
            </h2>
          </div>
          <Link
            to="/shop?filter=bestsellers"
            className="group inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-semibold text-espresso hover:text-champagne-dark transition-colors"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {bestSellers.length === 0 ? (
          <div className="py-12 text-center bg-brandWhite border border-sand-border rounded-[4px] space-y-2">
            <Gem className="w-7 h-7 text-champagne-dark mx-auto opacity-60" />
            <p className="font-serif text-lg text-espresso">Collection Showcase Coming Soon</p>
            <p className="text-xs text-espresso/60 max-w-md mx-auto">
              Our artisans are preparing new handcrafted pieces. Check back shortly or explore our store catalog.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Seasonal Diwali Collection Banner */}
      <DiwaliCollectionBanner />

      {/* 4. BRAND CRAFTSMANSHIP / EDITORIAL BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <GlowBorder>
          <div className="bg-[#EAE0D2]/50 border border-sand-border rounded-[4px] overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
              
              {/* Left Editorial text */}
              <div className="order-2 lg:order-1 lg:col-span-6 p-5 sm:p-12 lg:p-16 space-y-4 sm:space-y-6">
                <span className="eyebrow text-champagne-dark">Our Philosophy</span>
                <h2 className="font-serif text-2xl sm:text-4xl text-espresso font-medium leading-snug">
                  {storyHeadline}
                </h2>
                <p className="font-sans text-xs sm:text-base text-espresso/75 leading-relaxed max-w-md">
                  Zewar by Khushboo brings you handcrafted designs that blend tradition with modern elegance. Every pearl is knotted by hand, every stone framed in gold foil with reverence.
                </p>
                <div className="pt-1 sm:pt-2">
                  <Link
                    to="/shop"
                    className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-6 py-3 bg-espresso text-ivory text-xs uppercase tracking-widest font-semibold rounded-[2px] hover:bg-espresso-light transition-all"
                  >
                    <span>Explore Collections</span>
                    <ArrowRight className="w-3.5 h-3.5 text-champagne" />
                  </Link>
                </div>
              </div>

              {/* Right Hand / Brand Story Image */}
              <div className="order-1 lg:order-2 lg:col-span-6 h-60 sm:h-96 lg:h-full relative overflow-hidden bg-gradient-to-br from-sand/60 to-ivory flex items-center justify-center">
                {storyImage ? (
                  <img
                    src={storyImage}
                    alt="Zewar Craftsmanship"
                    className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-700"
                  />
                ) : (
                  <div className="text-center p-8 space-y-3">
                    <Sparkles className="w-8 h-8 text-champagne-dark mx-auto" />
                    <p className="font-serif text-lg text-espresso">Handcrafted Heritage</p>
                  </div>
                )}
              </div>

            </div>
          </div>
        </GlowBorder>
      </section>

      {/* 5. OUR COLLECTIONS */}
      <section id="collections" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8 sm:mb-10">
          <div>
            <span className="eyebrow text-champagne-dark">Curated Silhouettes</span>
            <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-medium text-espresso mt-1">
              Our Collections
            </h2>
          </div>
          <Link
            to="/shop"
            className="group inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-semibold text-espresso hover:text-champagne-dark transition-colors"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {activeCategories.length === 0 ? (
          <div className="py-10 text-center bg-brandWhite border border-sand-border rounded-[4px] text-xs text-espresso/60">
            Categories will appear here once added in the admin catalog.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {activeCategories.slice(0, 4).map((cat) => (
              <Link
                key={cat.id}
                to={`/shop?category=${cat.slug}`}
                className="group flex flex-col items-center text-center space-y-3"
              >
                <div className="relative w-full aspect-[4/5] rounded-[3px] overflow-hidden bg-sand/50 border border-sand-border shadow-sm flex items-center justify-center">
                  {cat.image ? (
                    <>
                      <img
                        src={cat.image}
                        alt={cat.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                      />
                      <div className="absolute inset-0 bg-espresso/15 group-hover:bg-transparent transition-colors" />
                    </>
                  ) : (
                    <Gem className="w-8 h-8 text-champagne-dark/60" />
                  )}
                </div>
                <h3 className="font-serif text-base sm:text-lg font-medium text-espresso group-hover:text-champagne-dark transition-colors">
                  {cat.name}
                </h3>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Seasonal Curated Gifting Section */}
      <DiwaliGifting />

      {/* Seasonal Brand Story Note */}
      <DiwaliStory />

      {/* Seasonal Diya Divider */}
      <DiyaDivider />

      {/* 6. TESTIMONIALS */}
      {publishedTestimonials.length > 0 && (
        <section className="bg-[#FAF7F0] border-y border-sand-border py-16 sm:py-20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-10">
            <div>
              <span className="eyebrow text-champagne-dark">From Our Patrons</span>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-espresso mt-1">
                Cherished Moments
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
              {publishedTestimonials.slice(0, 3).map((t, idx) => (
                <div
                  key={t.id || idx}
                  className="p-6 bg-brandWhite border border-sand-border rounded-[3px] shadow-subtle space-y-4"
                >
                  <div className="flex text-champagne">
                    {[...Array(t.rating || 5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-champagne text-champagne" />
                    ))}
                  </div>
                  <p className="font-sans text-xs sm:text-sm text-espresso/80 italic leading-relaxed">
                    "{t.text}"
                  </p>
                  <div className="pt-2 border-t border-sand-border/50">
                    <p className="text-xs font-semibold text-espresso">{t.customerName}</p>
                    <p className="text-[11px] text-espresso/50">{t.location || 'India'} • Verified Buyer</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Seasonal Diya Divider */}
      <DiyaDivider />

      {/* 7. INSTAGRAM GALLERY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <div>
          <span className="eyebrow text-champagne-dark">Follow Our Journey</span>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-espresso mt-1">
            @zewar_by_khushboo
          </h2>
          <a
            href={BRAND.instagramUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-champagne-dark font-medium hover:underline mt-1"
          >
            <InstagramIcon className="w-3.5 h-3.5" />
            <span>Join our community on Instagram</span>
          </a>
        </div>

        {activeInstagram.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {activeInstagram.slice(0, 4).map((item, idx) => (
              <a
                key={item.id || idx}
                href={item.postUrl || BRAND.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="group relative aspect-square bg-sand rounded-[2px] overflow-hidden block shadow-subtle"
              >
                <img
                  src={item.imageUrl}
                  alt={item.caption || `Zewar Instagram feature ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-espresso/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-ivory">
                  <InstagramIcon className="w-6 h-6" />
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

    </div>
  );
};
