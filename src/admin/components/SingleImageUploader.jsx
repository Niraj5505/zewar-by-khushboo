import React, { useState, useRef } from 'react';
import { UploadCloud, Loader2, AlertCircle, X } from 'lucide-react';
import { uploadImageFile } from './ImageUploader';

export const SingleImageUploader = ({
  value = '',
  onChange,
  folder = 'zewar-banners',
  placeholder = '/images/hero-jewellery.jpg',
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const handleFile = async (file) => {
    if (!file) return;
    setError('');
    setIsUploading(true);
    try {
      const uploaded = await uploadImageFile(file, { folder, maxSizeMb: 8 });
      onChange(uploaded.url);
    } catch (err) {
      setError(err?.message || 'Image upload failed.');
    } finally {
      setIsUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 px-3 py-2 text-xs border border-sand-border rounded-[2px] font-mono outline-none focus:ring-2 focus:ring-champagne"
        />
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        />
        <button
          type="button"
          disabled={isUploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-champagne hover:bg-champagne-hover disabled:opacity-60 text-espresso text-xs font-semibold rounded-[2px] whitespace-nowrap"
        >
          {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UploadCloud className="w-3.5 h-3.5" />}
          <span>{isUploading ? 'Uploading...' : 'Upload'}</span>
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="Clear image"
            className="p-2 border border-sand-border hover:bg-rose-50 text-rose-600 rounded-[2px]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {value && (
        <div className="w-28 aspect-[4/3] rounded-[2px] overflow-hidden border border-sand-border bg-sand/30">
          <img
            src={value}
            alt="Uploaded preview"
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.src = '/images/hero-jewellery.jpg';
            }}
          />
        </div>
      )}

      {error && (
        <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-[2px] flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
};
