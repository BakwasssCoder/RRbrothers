'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { X, Upload, Link2, Check } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/ui/toast';

const FOLDERS = ['products', 'banners', 'collections', 'brand', 'campaigns'];

export function MediaPicker({ folder = 'products', multiple = true, onPick, onClose }: {
  folder?: string; multiple?: boolean;
  onPick: (urls: string[]) => void; onClose: () => void;
}) {
  const [items, setItems] = useState<{ id: string; url: string; filename: string | null }[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [bucket, setBucket] = useState(folder);
  const [busy, setBusy] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const { push } = useToast();

  useEffect(() => { void load(); /* eslint-disable-next-line */ }, [bucket]);

  async function load() {
    const sb = createClient();
    if (!sb) return;
    const { data } = await sb.from('media').select('id,url,filename')
      .eq('folder', bucket).order('created_at', { ascending: false }).limit(120);
    setItems(data ?? []);
  }

  async function upload(files: FileList) {
    setBusy(true);
    const sb = createClient();
    if (!sb) { setBusy(false); push('Uploads unavailable', 'error'); return; }
    for (const file of Array.from(files)) {
      const path = `${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`;
      const { error } = await sb.storage.from(bucket).upload(path, file, { cacheControl: '31536000', upsert: false });
      if (error) { push(`Upload failed: ${error.message}`, 'error'); continue; }
      const { data: pub } = sb.storage.from(bucket).getPublicUrl(path);
      await sb.from('media').insert({
        url: pub.publicUrl, path, folder: bucket, filename: file.name,
        mime_type: file.type, size_bytes: file.size,
      });
    }
    setBusy(false);
    await load();
    push('Upload complete');
  }

  async function addByUrl() {
    if (!/^https?:\/\//.test(urlInput)) { push('Enter a valid image URL', 'error'); return; }
    const sb = createClient();
    if (!sb) { push('Media library unavailable', 'error'); return; }
    await sb.from('media').insert({ url: urlInput, folder: bucket, filename: urlInput.split('/').pop() });
    setUrlInput(''); await load(); push('Image added');
  }

  return (
    <div className="fixed inset-0 z-[140] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Media library">
      <div className="absolute inset-0 bg-ink/85 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex h-[85vh] w-full max-w-4xl flex-col border-2 border-bone/25 bg-ink-800">
        <header className="flex items-center justify-between border-b border-bone/15 px-5 py-3">
          <h2 className="font-display uppercase tracking-wideish">Media Library</h2>
          <button onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>

        <div className="flex flex-wrap items-center gap-2 border-b border-bone/15 px-5 py-3">
          <label htmlFor="mp-folder" className="sr-only">Folder</label>
          <select id="mp-folder" value={bucket} onChange={(e) => setBucket(e.target.value)}
            className="border border-bone/20 bg-ink px-3 py-2 font-mono text-[10px] uppercase tracking-wideish">
            {FOLDERS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
          <button onClick={() => fileRef.current?.click()} disabled={busy} className="btn-ghost btn-sm">
            <Upload size={12} />{busy ? 'Uploading…' : 'Upload'}
          </button>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden"
            onChange={(e) => e.target.files && upload(e.target.files)} />
          <div className="ml-auto flex">
            <label htmlFor="mp-url" className="sr-only">Image URL</label>
            <input id="mp-url" value={urlInput} onChange={(e) => setUrlInput(e.target.value)}
              placeholder="…or paste an image URL" className="input border-r-0 py-2 text-xs" />
            <button onClick={addByUrl} className="border border-l-0 border-bone/25 px-3 hover:text-brass"><Link2 size={13} /></button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {!items.length ? (
            <p className="text-sm text-smoke">Nothing in this folder yet. Upload something.</p>
          ) : (
            <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
              {items.map((m) => {
                const on = selected.includes(m.url);
                return (
                  <button key={m.id} onClick={() => setSelected(multiple ? (on ? selected.filter((u) => u !== m.url) : [...selected, m.url]) : [m.url])}
                    className={`relative aspect-square border-2 transition-colors ${on ? 'border-brass' : 'border-bone/15 hover:border-bone/40'}`}>
                    <Image src={m.url} alt={m.filename ?? ''} fill sizes="140px" className="object-cover" />
                    {on && <span className="absolute right-1 top-1 bg-brass p-1 text-ink"><Check size={11} strokeWidth={3} /></span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <footer className="flex items-center justify-between border-t border-bone/15 px-5 py-3">
          <span className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{selected.length} selected</span>
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-ghost btn-sm">Cancel</button>
            <button onClick={() => onPick(selected)} disabled={!selected.length} className="btn-brass btn-sm">Use Selected</button>
          </div>
        </footer>
      </div>
    </div>
  );
}
