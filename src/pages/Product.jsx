import React, { useState, useEffect } from 'react';
import { SeoMeta } from '../components/seo/SeoMeta';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Star,
  Heart,
  ShoppingBag,
  ShieldCheck,
  Truck,
  RotateCcw,
  Sparkles,
  ChevronRight,
  Share2,
  Check,
  Ruler,
  Maximize2,
  MessageSquare,
  Send,
  Gem,
} from 'lucide-react';
import { ProductCard } from '../components/product/ProductCard';
import { Accordion } from '../components/ui/Accordion';
import { formatPaise, calculateDiscount } from '../lib/formatINR';
import { useCartStore } from '../store/cartStore';
import { useWishlistStore } from '../store/wishlistStore';
import { useUIStore } from '../store/uiStore';
import { usePopupStore } from '../store/popupStore';
import { toast } from '../store/toastStore';
import { BRAND } from '../lib/brand';
import { useCmsStore } from '../admin/lib/cmsStore';
import { GiftWrapBadge } from '../components/festive/commerce/GiftWrapBadge';
import { triggerFestiveConfetti } from '../components/festive/overlays/DiwaliConfettiBurst';

export const Product = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [copiedLink, setCopiedLink] = useState(false);
  const openPopup = usePopupStore((state) => state.openPopup);

  const { addItem } = useCartStore();
  const { isInWishlist, toggleWishlist } = useWishlistStore();
  const { showToast, openCart } = useUIStore();

  const cmsProducts = useCmsStore((s) => s.products);
  const fetchProducts = useCmsStore((s) => s.fetchProducts);
  const reviews = useCmsStore((s) => s.reviews);
  const fetchReviews = useCmsStore((s) => s.fetchReviews);

  useEffect(() => {
    fetchProducts(true);
    fetchReviews();

    if (typeof window !== 'undefined' && window.BroadcastChannel) {
      try {
        const chan = new BroadcastChannel('zewar_store_sync');
        chan.onmessage = (e) => {
          if (e.data?.type === 'CATALOG_UPDATED' || e.data?.type === 'INVENTORY_UPDATED') {
            fetchProducts(true);
          }
          if (e.data?.type === 'REVIEWS_UPDATED') {
            fetchReviews();
          }
        };
        return () => chan.close();
      } catch (err) {
        console.warn('BroadcastChannel error in Product:', err);
      }
    }
  }, [fetchProducts, fetchReviews]);

  const allProducts = cmsProducts || [];
  const product = allProducts.find((p) => p.slug === slug || p.id === slug) || null;
  const isFav = product ? isInWishlist(product.id) : false;
  const discount = product
    ? calculateDiscount(product.compareAtPricePaise, product.pricePaise)
    : 0;

  const relatedProducts = product
    ? allProducts.filter((p) => p.id !== product.id && p.status !== 'archived' && p.status !== 'draft').slice(0, 4)
    : [];

  // Gallery safe list (supports string URLs and { url, alt } objects)
  const galleryImages = product
    ? (Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : product.image
        ? [product.image]
        : []
      )
        .map((img) => (typeof img === 'string' ? img : img?.url || ''))
        .filter(Boolean)
    : [];

  // Product Reviews
  const productReviews = product
    ? (reviews || []).filter(
      (r) => (r.productId === product.id || r.productId === product.slug) && r.status === 'approved'
    )
    : [];

  // Review Form State
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewName, setReviewName] = useState('');
  const [reviewEmail, setReviewEmail] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setSelectedImage(0);
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  const handleAddToCart = (e) => {
    addItem(product, quantity);
    triggerFestiveConfetti(e?.clientX, e?.clientY);
    toast.success(`Added ${quantity} × ${product.name} to bag`, {
      product,
      action: { label: 'View Bag', href: '/cart' },
    });
    openPopup('cart');
  };

  const handleBuyNow = () => {
    addItem(product, quantity);
    navigate('/checkout');
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    showToast('Link copied to clipboard!');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewComment.trim()) {
      showToast('Please enter your name and review.');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await fetch('/api/reviews/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          productName: product.name,
          customerName: reviewName,
          customerEmail: reviewEmail,
          rating: reviewRating,
          title: reviewTitle || 'Verified Patron Experience',
          excerpt: reviewComment,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('Thank you! Your review has been submitted for moderation.', 'success');
        setShowReviewForm(false);
        setReviewComment('');
        setReviewTitle('');
        // Notify admin moderation
        if (typeof window !== 'undefined' && window.BroadcastChannel) {
          try {
            const chan = new BroadcastChannel('zewar_store_sync');
            chan.postMessage({ type: 'REVIEW_SUBMITTED' });
            setTimeout(() => chan.close(), 1000);
          } catch {
            // safe fallback
          }
        }
      } else {
        showToast(data.message || 'Failed to submit review.', 'error');
      }
    } catch (err) {
      console.error('Review submit error:', err);
      showToast('Unable to submit review right now. Please try again.', 'error');
    }
    setSubmittingReview(false);
  };

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <Gem className="w-10 h-10 text-champagne-dark mx-auto opacity-60" />
        <h1 className="font-serif text-3xl font-medium text-espresso">Piece Not Found</h1>
        <p className="text-xs sm:text-sm text-espresso/60 max-w-md mx-auto">
          This jewellery piece is no longer available or hasn&apos;t been published yet.
        </p>
        <Link
          to="/shop"
          className="inline-block px-7 py-3 bg-espresso text-ivory text-xs uppercase tracking-widest font-semibold rounded-[2px] hover:bg-espresso-light transition-colors"
        >
          Browse Collection
        </Link>
      </div>
    );
  }

  const formattedDimensions =
    typeof product.dimensions === 'object' && product.dimensions !== null
      ? `${product.dimensions.length || ''} × ${product.dimensions.width || ''} × ${product.dimensions.height || ''} cm`
      : product.dimensions || 'Standard Silhouette';

  const accordionItems = [
    {
      id: 'details',
      title: 'Product Details',
      content: (
        <div className="space-y-2 text-xs text-espresso/80 font-sans">
          <p><strong>SKU:</strong> {product.sku || 'ZBK-HEIRLOOM'}</p>
          <p><strong>Materials:</strong> {product.materials || '22k Gold Micron Plating on Pure Brass'}</p>
          <p><strong>Dimensions:</strong> {formattedDimensions}</p>
          <p><strong>Closure:</strong> {product.closure || 'Push back with safety stopper'}</p>
          <p><strong>Package Contents:</strong> {product.packageContents || 'Signature Zewar Keepsake Box & Velvet Pouch'}</p>
        </div>
      ),
    },
    {
      id: 'shipping',
      title: 'Shipping & Returns',
      content: (
        <div className="space-y-2 text-xs text-espresso/80 font-sans">
          <p>• {product.deliveryEstimate || 'Ships within 24-48 hours. 4-6 business days pan-India.'}</p>
          <p>• Free express shipping on all orders above ₹999.</p>
          <p>• Tamper-proof packaging with complimentary luxury gift unboxing presentation.</p>
          <p>• Easy 7-day exchange guarantee on unworn heirlooms.</p>
        </div>
      ),
    },
    {
      id: 'care',
      title: 'Care Instructions',
      content: (
        <div className="space-y-1.5 text-xs text-espresso/80 font-sans">
          <p>• Store in the provided Zewar zip-lock pouch or velvet box to protect micron plating.</p>
          <p>• Avoid direct contact with moisture, perfumes, sanitizers, and chemical hairsprays.</p>
          <p>• Gently wipe with the included soft microfiber cloth after each wear before storing.</p>
        </div>
      ),
    },
    {
      id: 'reviews',
      title: `Patron Reviews (${productReviews.length})`,
      content: (
        <div className="space-y-4 text-xs font-sans">
          {productReviews.length === 0 ? (
            <p className="text-espresso/60 italic">
              Be the first to share your experience with this handcrafted heirloom.
            </p>
          ) : (
            <div className="space-y-3 divide-y divide-sand-border/60">
              {productReviews.map((r, i) => (
                <div key={i} className="pt-3 first:pt-0 space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-espresso">{r.customerName}</span>
                      {r.verifiedPurchase && (
                        <span className="text-[10px] text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded font-medium">
                          Verified Patron
                        </span>
                      )}
                    </div>
                    <div className="flex text-champagne">
                      {[...Array(5)].map((_, sIdx) => (
                        <Star
                          key={sIdx}
                          className={`w-3 h-3 ${sIdx < r.rating ? 'fill-champagne text-champagne' : 'text-sand-border'}`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="font-medium text-espresso/90">{r.title}</p>
                  <p className="text-espresso/70 leading-relaxed">{r.excerpt}</p>
                  {r.reply && (
                    <div className="p-2.5 bg-sand/30 border-l-2 border-champagne text-espresso/80 text-[11px] mt-2 rounded-[2px]">
                      <span className="font-semibold text-espresso block">Studio Response:</span>
                      {r.reply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {!showReviewForm ? (
            <button
              type="button"
              onClick={() => setShowReviewForm(true)}
              className="mt-2 px-3 py-1.5 border border-sand-border hover:bg-sand/30 text-espresso text-xs font-semibold rounded-[2px] transition-colors"
            >
              Write a Review
            </button>
          ) : (
            <form onSubmit={handleSubmitReview} className="p-4 bg-brandWhite border border-sand-border rounded space-y-3 mt-3">
              <h4 className="font-serif font-medium text-espresso">Review This Piece</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Your Name *"
                  value={reviewName}
                  onChange={(e) => setReviewName(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-ivory border border-sand-border rounded"
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  value={reviewEmail}
                  onChange={(e) => setReviewEmail(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-ivory border border-sand-border rounded"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-semibold text-espresso/60 block mb-1">
                  Rating:
                </label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setReviewRating(star)}
                      className="p-0.5 text-champagne"
                    >
                      <Star
                        className={`w-4 h-4 ${star <= reviewRating ? 'fill-champagne text-champagne' : 'text-sand-border'}`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                placeholder="Review Headline (e.g. Royal finish for my wedding)"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-ivory border border-sand-border rounded"
              />
              <textarea
                required
                rows={3}
                placeholder="Share your thoughts on craftsmanship, weight, and presentation..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-ivory border border-sand-border rounded"
              />
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowReviewForm(false)}
                  className="px-3 py-1 border border-sand-border text-xs rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-4 py-1 bg-espresso text-ivory text-xs font-semibold rounded hover:bg-espresso-light"
                >
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-12 sm:space-y-16">
      <SeoMeta
        title={`${product.name} | Zewar by Khushboo`}
        description={
          product.subtitle ||
          product.description ||
          `${product.name} — Handcrafted royal heritage jewellery by Zewar by Khushboo.`
        }
        path={`/product/${product.slug || product.id}`}
        image={galleryImages[0]}
        type="product"
        schema={[
          {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.name,
            description: product.description || product.subtitle || product.name,
            image: galleryImages.length > 0
              ? galleryImages.map((img) =>
                img.startsWith('http')
                  ? img
                  : `https://www.zewarbykhusboo.shop${img.startsWith('/') ? '' : '/'}${img}`
              )
              : undefined,
            sku: product.sku || product.id,
            brand: {
              '@type': 'Brand',
              name: 'Zewar by Khushboo',
            },
            offers: {
              '@type': 'Offer',
              url: `https://www.zewarbykhusboo.shop/product/${product.slug || product.id}`,
              priceCurrency: 'INR',
              price: product.pricePaise ? (product.pricePaise / 100).toFixed(2) : undefined,
              availability:
                product.stock !== undefined && product.stock <= 0
                  ? 'https://schema.org/OutOfStock'
                  : 'https://schema.org/InStock',
              itemCondition: 'https://schema.org/NewCondition',
            },
            ...(productReviews.length > 0
              ? {
                aggregateRating: {
                  '@type': 'AggregateRating',
                  ratingValue: (
                    productReviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0) / productReviews.length
                  ).toFixed(1),
                  reviewCount: productReviews.length,
                },
              }
              : {}),
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: 'https://www.zewarbykhusboo.shop/',
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: product.categoryName || product.category || 'Jewellery',
                item: `https://www.zewarbykhusboo.shop/shop?category=${encodeURIComponent(product.category || 'all')}`,
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: product.name,
                item: `https://www.zewarbykhusboo.shop/product/${product.slug || product.id}`,
              },
            ],
          },
        ]}
      />
      {/* 1. Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-xs text-espresso/60 font-sans">
        <Link to="/" className="hover:text-espresso">Home</Link>
        <ChevronRight className="w-3.5 h-3.5 text-espresso/40" />
        <Link to={`/shop?category=${product.category || 'all'}`} className="hover:text-espresso capitalize">
          {product.categoryName || product.category || 'Jewellery'}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-espresso/40" />
        <span className="text-espresso font-medium truncate">{product.name}</span>
      </nav>

      {/* 2. Main Product Grid (Gallery + Details) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
        {/* Left Column: Gallery (6 cols) */}
        <div className="lg:col-span-6 space-y-4">
          {/* Main Large Image (4:5 Ratio) */}
          <div
            onClick={() =>
              galleryImages.length > 0 &&
              openPopup('lightbox', { images: galleryImages, initialIndex: selectedImage })
            }
            className="relative aspect-[4/5] bg-sand/50 rounded-[4px] overflow-hidden border border-sand-border shadow-subtle group cursor-zoom-in flex items-center justify-center"
          >
            {galleryImages.length > 0 ? (
              <img
                src={galleryImages[selectedImage] || galleryImages[0]}
                alt={product.name}
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
            ) : (
              <Gem className="w-12 h-12 text-champagne-dark/50" />
            )}
            {discount > 0 && (
              <span className="absolute top-4 left-4 bg-espresso text-ivory text-[10px] uppercase font-bold tracking-widest px-2.5 py-1 rounded-[2px]">
                {discount}% Off
              </span>
            )}
            {galleryImages.length > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openPopup('lightbox', { images: galleryImages, initialIndex: selectedImage });
                }}
                className="absolute bottom-3 right-3 p-2 bg-ivory/80 hover:bg-ivory text-espresso rounded-full shadow-sm backdrop-blur-sm transition-colors"
                aria-label="Enlarge image"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Thumbnails */}
          {galleryImages.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
              {galleryImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`w-16 h-20 flex-shrink-0 rounded-[2px] overflow-hidden border transition-all ${selectedImage === idx
                      ? 'border-espresso ring-1 ring-espresso shadow-sm'
                      : 'border-sand-border/70 opacity-70 hover:opacity-100'
                    }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Information & Add to Bag (6 cols) */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2 border-b border-sand-border pb-4">
            <div className="flex items-center justify-between">
              <span className="eyebrow text-champagne-dark">
                {product.categoryName || product.category || 'Heirloom Jewellery'}
              </span>
              <button
                type="button"
                onClick={handleShare}
                className="p-1.5 text-espresso/60 hover:text-espresso rounded transition-colors"
                title="Share piece"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
              </button>
            </div>

            <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-medium text-espresso">
              {product.name}
            </h1>

            {/* Ratings Summary */}
            <div className="flex items-center gap-2 mt-2.5">
              <div className="flex text-champagne">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-champagne text-champagne" />
                ))}
              </div>
              <span className="text-xs text-espresso/70 font-sans font-medium">
                ({productReviews.length || product.reviewCount || 0} {(productReviews.length || product.reviewCount || 0) === 1 ? 'customer review' : 'customer reviews'})
              </span>
            </div>

            {/* Price Row */}
            <div className="flex items-baseline gap-3 mt-4">
              <span className="font-serif text-3xl font-bold text-espresso">
                {formatPaise(product.pricePaise)}
              </span>
              {product.compareAtPricePaise && product.compareAtPricePaise > product.pricePaise && (
                <span className="font-sans text-base text-espresso/45 line-through">
                  {formatPaise(product.compareAtPricePaise)}
                </span>
              )}
              <span className="text-xs text-emerald-700 font-semibold uppercase tracking-wider">
                Inclusive of all taxes
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-3 border-t border-sand-border/80 pt-4">
            {product.shortDescription && (
              <p className="font-sans text-sm text-espresso/85 leading-relaxed">
                {product.shortDescription}
              </p>
            )}
            {product.longDescription && product.longDescription !== product.shortDescription && (
              <p className="font-sans text-sm text-espresso/75 leading-relaxed">
                {product.longDescription}
              </p>
            )}
            <div className="p-4 bg-gradient-to-r from-[#F9F2E2] via-[#F3E5C2] to-[#F9F2E2] border border-champagne/70 border-l-4 border-l-champagne-dark rounded-[3px] shadow-sm space-y-1">
              <span className="text-[11px] uppercase tracking-widest font-extrabold text-espresso block">
                ✦ THE ZEWAR PROMISE
              </span>
              <p className="font-serif font-bold text-sm sm:text-base text-champagne-dark leading-relaxed">
                &ldquo;{product.promise || BRAND.promise}&rdquo;
              </p>
            </div>
          </div>

          {/* Feature Badges */}
          <div className="flex flex-wrap gap-2.5">
            {(product.features || ['Handmade with Love', 'Nickel Free & Hypoallergenic', '22k Gold Micron Finish']).map((f, i) => (
              <span
                key={i}
                className="px-3 py-1.5 bg-[#F5EFE6] border border-sand-border text-espresso text-xs font-medium tracking-wide rounded-[2px] flex items-center gap-1.5"
              >
                <Sparkles className="w-3 h-3 text-champagne" />
                <span>{f}</span>
              </span>
            ))}
            <button
              type="button"
              onClick={() => openPopup('sizeguide')}
              className="px-3 py-1.5 bg-ivory border border-champagne/50 hover:bg-champagne/15 text-espresso text-xs font-semibold tracking-wide rounded-[2px] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Ruler className="w-3.5 h-3.5 text-champagne-dark" />
              <span>Size Guide</span>
            </button>
            <GiftWrapBadge />
          </div>

          {/* Quantity Selector & Action Buttons */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center gap-4">
              <span className="text-xs uppercase tracking-wider font-semibold text-espresso">Quantity</span>
              <div className="flex items-center border border-sand-border rounded-[2px] bg-brandWhite">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-1.5 text-espresso/70 hover:text-espresso font-semibold"
                >
                  -
                </button>
                <span className="px-4 py-1.5 text-xs font-bold text-espresso min-w-[2rem] text-center">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock !== undefined ? product.stock : 20, q + 1))}
                  className="px-3.5 py-1.5 text-espresso/70 hover:text-espresso font-semibold"
                >
                  +
                </button>
              </div>
              <span className="text-xs text-emerald-700 font-medium">
                In Stock ({product.stock !== undefined ? product.stock : 14} available)
              </span>
            </div>

            {/* Buttons: Add to Cart (Champagne) & Buy Now */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={handleAddToCart}
                className="w-full py-3.5 px-6 bg-[#C6A15B] hover:bg-[#A8843F] text-[#30251F] text-xs uppercase tracking-widest font-bold rounded-[2px] transition-colors shadow-sm flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4 text-[#30251F]" />
                <span>Add to Cart</span>
              </button>

              <button
                type="button"
                onClick={handleBuyNow}
                className="w-full py-3.5 px-6 bg-brandWhite border border-espresso/40 text-espresso hover:border-espresso hover:bg-espresso hover:text-ivory text-xs uppercase tracking-widest font-bold rounded-[2px] transition-all"
              >
                <span>Buy Now</span>
              </button>
            </div>

            {/* Wishlist Link */}
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className="inline-flex items-center gap-2 text-xs text-espresso/80 hover:text-espresso font-medium py-1 transition-colors"
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-600 text-rose-600' : 'text-espresso/60'}`} />
              <span>{isFav ? 'In your Wishlist' : 'Add to Wishlist'}</span>
            </button>
          </div>

          {/* Accordion Tabs */}
          <div className="pt-4">
            <Accordion items={accordionItems} />
          </div>
        </div>
      </div>

      {/* 3. "You May Also Like" Section */}
      <section className="pt-12 border-t border-sand-border space-y-8">
        <div>
          <span className="eyebrow text-champagne-dark">Complete the Look</span>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-espresso mt-1">
            You May Also Like
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
          {relatedProducts.map((p) => (
            <ProductCard key={p.id || p.slug} product={p} />
          ))}
        </div>
      </section>

      {/* 4. Mobile Fixed Bottom Purchase Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 bg-brandWhite border-t border-sand-border p-3.5 z-30 shadow-2xl flex items-center justify-between gap-3">
        <div>
          <p className="font-serif text-base font-bold text-espresso">
            {formatPaise(product.pricePaise)}
          </p>
          <span className="text-[10px] text-emerald-700 font-medium">In Stock</span>
        </div>
        <div className="flex gap-2 flex-1 max-w-xs justify-end">
          <button
            type="button"
            onClick={handleAddToCart}
            className="flex-1 py-3 bg-[#C6A15B] hover:bg-[#A8843F] text-[#30251F] text-xs font-bold uppercase tracking-wider rounded-[2px] shadow-sm flex items-center justify-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#30251F]" />
            <span>Add to Cart</span>
          </button>
        </div>
      </div>
    </div>
  );
};
