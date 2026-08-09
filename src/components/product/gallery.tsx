'use client';
import Image from 'next/image';
import { useState } from 'react';
import { X, ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import type { ProductImage } from '@/lib/types';

export function Gallery({ images, name }: { images: ProductImage[]; name: string }) {
  const [i, setI] = useState(0);
  const [full, setFull] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState('50% 50%');

  if (!images.length) {
    return <div className="flex aspect-square items-center justify-center border border-bone/10 bg-halftone bg-halftone">
      <span className="font-mono text-[10px] uppercase tracking-ultra text-smoke">No image</span>
    </div>;
  }

  const go = (d: number) => setI((p) => (p + d + images.length) % images.length);

  return (
    <>
      <div className="flex flex-col-reverse gap-3 md:flex-row">
        {images.length > 1 && (
          <div className="no-scrollbar flex gap-2 overflow-x-auto md:flex-col md:overflow-y-auto">
            {images.map((img, idx) => (
              <button key={img.id} onClick={() => setI(idx)} aria-label={`View image ${idx + 1}`}
                aria-current={idx === i}
                className={`relative h-20 w-16 shrink-0 overflow-hidden border transition-colors md:h-24 md:w-20 ${
                  idx === i ? 'border-brass' : 'border-bone/15 hover:border-bone/40'}`}>
                <Image src={img.url} alt="" fill sizes="80px" className="object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="relative flex-1">
          <div
            className="relative aspect-square overflow-hidden border border-bone/10 bg-ink-800"
            onMouseEnter={() => setZoom(true)}
            onMouseLeave={() => setZoom(false)}
            onMouseMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
            }}>
            <Image src={images[i].url} alt={images[i].alt ?? name} fill priority
              sizes="(max-width:768px) 100vw, 50vw"
              style={{ transformOrigin: origin }}
              className={`object-cover transition-transform duration-300 ${zoom ? 'scale-[1.9]' : 'scale-100'}`} />
            <button onClick={() => setFull(true)} aria-label="View fullscreen"
              className="absolute bottom-3 right-3 border border-bone/25 bg-ink/70 p-2 backdrop-blur-sm hover:text-brass">
              <Maximize2 size={14} />
            </button>
            <span className="absolute left-3 top-3 border border-bone/20 bg-ink/70 px-2 py-1 font-mono text-[9px] uppercase tracking-wideish backdrop-blur-sm">
              {String(i + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
            </span>
          </div>

          {images.length > 1 && (
            <>
              <button onClick={() => go(-1)} aria-label="Previous image"
                className="absolute left-2 top-1/2 -translate-y-1/2 border border-bone/20 bg-ink/70 p-2 backdrop-blur-sm hover:text-brass md:hidden"><ChevronLeft size={16} /></button>
              <button onClick={() => go(1)} aria-label="Next image"
                className="absolute right-2 top-1/2 -translate-y-1/2 border border-bone/20 bg-ink/70 p-2 backdrop-blur-sm hover:text-brass md:hidden"><ChevronRight size={16} /></button>
            </>
          )}
        </div>
      </div>

      {full && (
        <div className="fixed inset-0 z-[150] bg-ink" role="dialog" aria-modal="true" aria-label="Image viewer">
          <button onClick={() => setFull(false)} aria-label="Close viewer"
            className="absolute right-4 top-4 z-10 border border-bone/25 p-2.5 hover:text-brass"><X size={20} /></button>
          <button onClick={() => go(-1)} aria-label="Previous"
            className="absolute left-4 top-1/2 z-10 -translate-y-1/2 border border-bone/25 p-3 hover:text-brass"><ChevronLeft size={20} /></button>
          <button onClick={() => go(1)} aria-label="Next"
            className="absolute right-4 top-1/2 z-10 -translate-y-1/2 border border-bone/25 p-3 hover:text-brass"><ChevronRight size={20} /></button>
          <div className="relative h-full w-full p-10">
            <Image src={images[i].url} alt={images[i].alt ?? name} fill sizes="100vw" className="object-contain" />
          </div>
        </div>
      )}
    </>
  );
}
