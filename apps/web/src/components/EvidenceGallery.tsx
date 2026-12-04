import React, { useState } from 'react';
import { Camera, ExternalLink, ImageOff, X, ZoomIn } from 'lucide-react';

interface EvidenceGalleryProps {
  evidence: string[];
  emptyMessage?: string;
}

export const EvidenceGallery: React.FC<EvidenceGalleryProps> = ({
  evidence,
  emptyMessage = 'No photographic evidence attached.'
}) => {
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  if (!evidence || evidence.length === 0) {
    return (
      <div className="p-3 bg-slate-50 border border-dashed border-slate-200 rounded-lg text-xs text-slate-400 italic flex items-center gap-2">
        <Camera className="w-3.5 h-3.5" />
        <span>{emptyMessage}</span>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {evidence.map((url, idx) => {
          const isBroken = !!brokenUrls[url];
          const filename = url.split('/').pop() || `evidence-${idx + 1}`;
          return (
            <div
              key={`${url}-${idx}`}
              className="group relative rounded-xl border border-slate-200 bg-slate-100 overflow-hidden aspect-video flex items-center justify-center"
            >
              {isBroken ? (
                <div className="p-3 text-center flex flex-col items-center justify-center gap-1 text-slate-500">
                  <ImageOff className="w-5 h-5 text-slate-400" />
                  <span className="text-[10px] font-mono break-all line-clamp-1">{filename}</span>
                  <span className="text-[9px] text-slate-400">Demo Seed Reference</span>
                </div>
              ) : (
                <>
                  <img
                    src={url}
                    alt={`Report evidence ${idx + 1}: ${filename}`}
                    onError={() => setBrokenUrls((prev) => ({ ...prev, [url]: true }))}
                    className="w-full h-full object-cover cursor-pointer group-hover:scale-105 transition-transform duration-200"
                    onClick={() => setLightboxUrl(url)}
                  />
                  <button
                    type="button"
                    onClick={() => setLightboxUrl(url)}
                    className="absolute bottom-1.5 right-1.5 p-1 bg-slate-900/75 text-white rounded-md opacity-0 group-hover:opacity-100 transition"
                    title="Inspect full image"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          );
        })}
      </div>

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-slate-900 rounded-2xl border border-slate-700 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 text-xs text-slate-300">
              <span className="font-mono truncate">{lightboxUrl.split('/').pop()}</span>
              <div className="flex items-center gap-2">
                <a
                  href={lightboxUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sky-400 hover:text-sky-300 inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open</span>
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxUrl(null)}
                  className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                  aria-label="Close image preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[75vh] overflow-auto">
              <img src={lightboxUrl} alt="Evidence enlargement" className="max-h-[75vh] object-contain" />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
