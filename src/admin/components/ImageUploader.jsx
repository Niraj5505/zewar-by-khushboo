import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  X,
  Star,
  ArrowLeft,
  ArrowRight,
  Link as LinkIcon,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useCmsStore } from '../lib/cmsStore';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const UPLOAD_TIMEOUT_MS = 30000;

export async function compressImageToDataUrl(file, maxWidth = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable for image compression.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const outMime = file.type === 'image/png' ? 'image/jpeg' : file.type;
        resolve(canvas.toDataURL(outMime === 'image/webp' ? 'image/webp' : 'image/jpeg', quality));
      };
      img.onerror = () => reject(new Error(`"${file.name}" could not be read as a valid image.`));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error(`Failed to read "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

export async function uploadImageFile(file, { folder = 'zewar-jewellery', maxSizeMb = 8 } = {}) {
  const mime = file.type === 'image/jpg' ? 'image/jpeg' : file.type;
  if (!ALLOWED_TYPES.includes(mime)) {
    throw new Error(`"${file.name}" is not supported. Use JPG, JPEG, PNG, or WEBP.`);
  }
  if (file.size > maxSizeMb * 1024 * 1024) {
    throw new Error(`"${file.name}" exceeds the ${maxSizeMb} MB limit.`);
  }

  const token = useCmsStore.getState().currentAdmin?.token;
  if (!token) {
    throw new Error('Admin session expired. Please sign in again at /admin/login.');
  }

  const dataUrl = await compressImageToDataUrl(file);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

  try {
    const res = await fetch('/api/upload/image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        image: dataUrl,
        folder,
        filename: file.name,
      }),
      signal: controller.signal,
    });

    if (res.status === 401) {
      useCmsStore.getState().logoutAdmin();
      throw new Error('Session expired. Please sign in again at /admin/login.');
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success || !data?.url) {
      throw new Error(data?.message || `Upload failed (HTTP ${res.status}).`);
    }

    return {
      url: data.url,
      publicId: data.publicId || '',
      provider: data.provider || 'storage',
      alt: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim(),
    };
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error(`Upload timed out for "${file.name}". Please check your connection and retry.`);
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

function isValidImageUrl(raw) {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const ImageUploader = ({
  images = [],
  onChange,
  maxFiles = 8,
  maxSizeMb = 8,
  folder = 'zewar-jewellery',
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [showUrlBox, setShowUrlBox] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const fileInputRef = useRef(null);

  const normalizedImages = (images || [])
    .map((img) => (typeof img === 'string' ? { url: img, alt: '' } : img))
    .filter((img) => img && img.url);

  const handleFiles = async (fileList) => {
    setError('');
    setStatusMsg('');
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const remainingSlots = maxFiles - normalizedImages.length;
    if (remainingSlots <= 0) {
      setError(`Maximum of ${maxFiles} images already added. Remove an image to upload more.`);
      return;
    }

    const toUpload = files.slice(0, remainingSlots);
    setIsUploading(true);
    const uploadedItems = [];
    const failures = [];

    try {
      for (let i = 0; i < toUpload.length; i++) {
        const file = toUpload[i];
        setUploadProgress(`Uploading ${i + 1} of ${toUpload.length}: ${file.name}...`);
        try {
          const item = await uploadImageFile(file, { folder, maxSizeMb });
          // Avoid duplicate URLs in same gallery
          const alreadyExists =
            normalizedImages.some((ex) => ex.url === item.url) ||
            uploadedItems.some((ex) => ex.url === item.url);
          if (!alreadyExists) {
            uploadedItems.push(item);
          }
        } catch (err) {
          failures.push(err?.message || `Failed to upload "${file.name}".`);
        }
      }

      if (uploadedItems.length > 0) {
        onChange([...normalizedImages, ...uploadedItems].slice(0, maxFiles));
        setStatusMsg(`${uploadedItems.length} image${uploadedItems.length > 1 ? 's' : ''} uploaded & saved permanently.`);
      }

      if (failures.length > 0) {
        setError(failures.join(' '));
      }
    } finally {
      setIsUploading(false);
      setUploadProgress('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (!isUploading && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleAddUrl = (e) => {
    e.preventDefault();
    setError('');
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!isValidImageUrl(trimmed)) {
      setError('Please enter a valid HTTPS image URL or /images/... path.');
      return;
    }
    if (normalizedImages.some((it) => it.url === trimmed)) {
      setError('This image URL is already in the gallery.');
      return;
    }
    onChange([...normalizedImages, { url: trimmed, alt: '' }].slice(0, maxFiles));
    setUrlInput('');
    setShowUrlBox(false);
    setStatusMsg('Image URL added.');
  };

  const handleRemove = (index) => {
    onChange(normalizedImages.filter((_, i) => i !== index));
  };

  const handleSetPrimary = (index) => {
    if (index === 0) return;
    const selected = normalizedImages[index];
    const rest = normalizedImages.filter((_, i) => i !== index);
    onChange([selected, ...rest]);
  };

  const handleMove = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= normalizedImages.length) return;
    const copy = [...normalizedImages];
    const temp = copy[index];
    copy[index] = copy[targetIndex];
    copy[targetIndex] = temp;
    onChange(copy);
  };

  const handleAltChange = (index, alt) => {
    const copy = [...normalizedImages];
    copy[index] = { ...copy[index], alt };
    onChange(copy);
  };

  return (
    <div className="space-y-4">
      {/* Upload Zone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => !isUploading && fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-[4px] p-6 text-center transition-all duration-200 group ${
          isUploading
            ? 'border-champagne bg-sand/30 cursor-wait'
            : 'border-sand-border hover:border-champagne bg-ivory/40 hover:bg-sand/20 cursor-pointer'
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          multiple
          disabled={isUploading}
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
        <div className="flex flex-col items-center justify-center space-y-2">
          <div className="w-10 h-10 rounded-full bg-sand/60 flex items-center justify-center text-champagne-dark group-hover:scale-105 transition-transform">
            {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <UploadCloud className="w-5 h-5" />}
          </div>
          <div>
            <p className="text-xs font-semibold text-espresso font-sans">
              {isUploading ? uploadProgress || 'Uploading image...' : 'Click or drag jewellery photographs here'}
            </p>
            <p className="text-[11px] text-espresso/50 font-sans mt-0.5">
              Supports JPG, JPEG, PNG, WEBP up to {maxSizeMb}MB. Compressed &amp; permanently stored automatically.
            </p>
          </div>
        </div>
      </div>

      {/* Manual URL Link Button */}
      <div className="flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={() => setShowUrlBox(!showUrlBox)}
          className="inline-flex items-center gap-1.5 text-champagne-dark hover:text-espresso font-semibold font-sans transition-colors"
        >
          <LinkIcon className="w-3.5 h-3.5" />
          <span>{showUrlBox ? 'Hide image URL input' : 'Add image via URL / CDN'}</span>
        </button>
        <span className="text-[11px] text-espresso/50">
          {normalizedImages.length} of {maxFiles} images added
        </span>
      </div>

      {showUrlBox && (
        <form onSubmit={handleAddUrl} className="flex gap-2 p-3 bg-sand/20 border border-sand-border rounded-[2px]">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://... or /images/photo.jpg"
            className="flex-1 px-3 py-1.5 text-xs bg-white border border-sand-border rounded-[2px] text-espresso outline-none focus:ring-2 focus:ring-champagne"
          />
          <button
            type="submit"
            className="px-4 py-1.5 bg-champagne hover:bg-champagne-hover text-espresso font-semibold text-xs uppercase tracking-wider rounded-[2px] transition-colors"
          >
            Add URL
          </button>
        </form>
      )}

      {statusMsg && !error && (
        <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 p-2.5 rounded-[2px] font-sans flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{statusMsg}</span>
        </p>
      )}

      {error && (
        <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-2.5 rounded-[2px] font-sans flex items-start gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </p>
      )}

      {/* Gallery Grid */}
      {normalizedImages.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 pt-2">
          {normalizedImages.map((item, index) => (
            <div
              key={`${item.url}-${index}`}
              className={`relative group bg-white border rounded-[3px] overflow-hidden shadow-subtle flex flex-col ${
                index === 0 ? 'border-champagne ring-1 ring-champagne' : 'border-sand-border'
              }`}
            >
              {/* Image Preview */}
              <div className="relative aspect-[4/5] bg-sand/30 overflow-hidden">
                <img
                  src={item.url}
                  alt={item.alt || `Product image ${index + 1}`}
                  className="w-full h-full object-cover object-center"
                  onError={(e) => {
                    e.currentTarget.src = '/images/hero-jewellery.jpg';
                  }}
                />

                {/* Primary Badge */}
                {index === 0 && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 bg-champagne text-espresso text-[10px] font-bold tracking-wider uppercase rounded-[2px] shadow-sm flex items-center gap-1">
                    <Star className="w-2.5 h-2.5 fill-espresso" />
                    Cover
                  </span>
                )}

                {/* Action buttons overlay */}
                <div className="absolute inset-0 bg-espresso/45 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-2">
                  {index !== 0 && (
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(index)}
                      title="Set as primary cover"
                      className="p-1.5 bg-white text-espresso hover:bg-champagne rounded transition-colors text-xs"
                    >
                      <Star className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {index > 0 && (
                    <button
                      type="button"
                      onClick={() => handleMove(index, -1)}
                      title="Move left"
                      className="p-1.5 bg-white text-espresso hover:bg-champagne rounded transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {index < normalizedImages.length - 1 && (
                    <button
                      type="button"
                      onClick={() => handleMove(index, 1)}
                      title="Move right"
                      className="p-1.5 bg-white text-espresso hover:bg-champagne rounded transition-colors"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemove(index)}
                    title="Remove image"
                    className="p-1.5 bg-white text-rose-600 hover:bg-rose-50 rounded transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Alt Text Input */}
              <div className="p-2 border-t border-sand-border/60 bg-ivory/30">
                <input
                  type="text"
                  value={item.alt || ''}
                  onChange={(e) => handleAltChange(index, e.target.value)}
                  placeholder="Alt text (SEO)..."
                  className="w-full px-2 py-1 text-[11px] bg-white border border-sand-border rounded-[2px] text-espresso placeholder:text-espresso/40 focus:ring-1 focus:ring-champagne outline-none"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
