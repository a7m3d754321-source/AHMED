import React, { useRef, useState } from 'react';
import { Camera, ImageIcon, Trash2, Maximize2, X } from 'lucide-react';
import { compressImageFile } from '../../utils/formatters';

interface ImageAttachmentInputProps {
  label: string;
  value?: string;
  onChange: (dataUrl: string | undefined) => void;
  compact?: boolean;
}

export const ImageAttachmentInput: React.FC<ImageAttachmentInputProps> = ({
  label,
  value,
  onChange,
  compact = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const compressed = await compressImageFile(file);
      onChange(compressed);
    } catch {
      setError('تعذر معالجة الصورة المختارة');
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-slate-700">{label}</label>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {value ? (
        <div className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-100">
          <img
            src={value}
            alt={label}
            referrerPolicy="no-referrer"
            className={`w-full object-cover ${compact ? 'h-28' : 'h-40'}`}
          />
          <div className="flex items-center justify-between gap-2 px-3 py-2 bg-white border-t border-slate-200">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
            >
              تغيير الصورة
            </button>
            <button
              type="button"
              onClick={() => onChange(undefined)}
              className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              إزالة
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={loading}
          className={`w-full min-h-[48px] rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-slate-400 transition-colors flex items-center justify-center gap-2 text-xs font-semibold text-slate-700 ${
            compact ? 'py-2.5 px-3' : 'py-4 px-4'
          }`}
        >
          <Camera className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{loading ? 'جاري ضغط وحفظ الصورة...' : 'التقاط أو إرفاق صورة'}</span>
        </button>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
};

interface ResilientThumbnailProps {
  src?: string;
  alt: string;
  caption?: string;
  className?: string;
}

export const ResilientThumbnail: React.FC<ResilientThumbnailProps> = ({
  src,
  alt,
  caption,
  className = 'h-28',
}) => {
  const [failed, setFailed] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`w-full ${className} rounded-xl border border-slate-200 bg-slate-100 flex flex-col items-center justify-center gap-1 text-slate-400 p-2`}
      >
        <ImageIcon className="w-5 h-5" />
        <span className="text-[11px] font-medium text-slate-500 text-center">
          {caption || 'لا توجد صورة'}
        </span>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setPreviewOpen(true)}
        className={`group relative w-full ${className} rounded-xl border border-slate-200 overflow-hidden bg-slate-100 text-right block focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-600`}
      >
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent flex items-end justify-between p-2">
          {caption && (
            <span className="text-[11px] font-semibold text-white truncate">{caption}</span>
          )}
          <span className="w-7 h-7 rounded-lg bg-white/90 text-slate-900 flex items-center justify-center shrink-0">
            <Maximize2 className="w-3.5 h-3.5" />
          </span>
        </div>
      </button>

      {previewOpen && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="relative max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <span className="text-sm font-bold text-slate-900">{caption || alt}</span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-600"
                aria-label="إغلاق المعاينة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={src}
              alt={alt}
              referrerPolicy="no-referrer"
              className="w-full max-h-[75dvh] object-contain bg-slate-950"
            />
          </div>
        </div>
      )}
    </>
  );
};
