'use client';
import { useRef, useState } from 'react';
import Image from 'next/image';
import { Upload, Trash2, Copy, Search } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { deleteRow } from '@/lib/admin/actions';
import { useToast } from '@/components/ui/toast';

const FOLDERS = ['products', 'banners', 'collections', 'brand', 'campaigns', 'reviews'];

export function MediaLibrary({ initial }: { initial: any[] }) {
  const [items, setItems] = useState(initial);
  const [folder, setFolder] = useState('products');
  const [term, setTerm] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { push } = useToast();

  const visible = items.filter((m) =>
    (!term || (m.filename ?? '').toLowerCase().includes(term.toLowerCase())) &&
    (folder === 'all' || m.folder === folder));

  async function upload(files: FileList) {
    setBusy(true);
    const sb = createClient();
    if (!sb) { setBusy(false); push('Uploads unavailable', 'error'); return; }
    const added: any[] = [];
    for (const file of Array.from(files)) {
      const path = `${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`;
      const { error } = await sb.storage.from(folder === 'all' ? 'products' : folder)
        .upload(path, file, { cacheControl: '31536000' });
      if (error) { push(`Upload failed: ${error.message}`, 'error'); continue; }
      const { data: pub } = sb.storage.from(folder === 'all' ? 'products' : folder).getPublicUrl(path);
      const { data: row } = await sb.from('media').insert({
        url: pub.publicUrl, path, folder: folder === 'all' ? 'products' : folder,
        filename: file.name, mime_type: file.type, size_bytes: file.size,
      }).select().single();
      if (row) added.push(row);
    }
    setItems([...added, ...items]);
    setBusy(false);
    push(`${added.length} file(s) uploaded`);
  }

  return (
    <div className="p-5 md:p-8">
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <label htmlFor="mf" className="sr-only">Folder</label>
        <select id="mf" value={folder} onChange={(e) => setFolder(e.target.value)}
          className="border border-bone/20 bg-ink-800 px-3 py-2.5 font-mono text-[10px] uppercase tracking-wideish">
          <option value="all">All folders</option>
          {FOLDERS.map((f) => <option key={f} value={f}>{f}</option>)}
        </select>
        <div className="flex min-w-[200px] flex-1 items-center border border-bone/20 bg-ink-800">
          <Search size={14} className="ml-3 text-smoke" aria-hidden />
          <label htmlFor="ms" className="sr-only">Search media</label>
          <input id="ms" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search filenames"
            className="w-full bg-transparent px-3 py-2.5 text-sm focus:outline-none" />
        </div>
        <button onClick={() => fileRef.current?.click()} disabled={busy} className="btn-brass btn-sm">
          <Upload size={13} />{busy ? 'Uploading…' : 'Upload'}
        </button>
        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden"
          onChange={(e) => e.target.files && upload(e.target.files)} />
      </div>

      {!visible.length ? (
        <p className="text-sm text-smoke">Nothing here yet.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
          {visible.map((m) => (
            <figure key={m.id} className="group border border-bone/15 bg-ink-800">
              <div className="relative aspect-square">
                <Image src={m.url} alt={m.filename ?? ''} fill sizes="200px" className="object-cover" />
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-ink/85 opacity-0 transition-opacity group-hover:opacity-100">
                  <button aria-label="Copy URL" className="p-2 hover:text-brass"
                    onClick={() => { navigator.clipboard.writeText(m.url); push('URL copied'); }}><Copy size={13} /></button>
                  <button aria-label="Delete" className="p-2 hover:text-oxblood-600"
                    onClick={async () => {
                      if (!confirm('Delete this file record?')) return;
                      const res = await deleteRow('media', m.id);
                      if (res.ok) { setItems(items.filter((x) => x.id !== m.id)); push('Deleted'); }
                    }}><Trash2 size={13} /></button>
                </div>
              </div>
              <figcaption className="truncate px-2 py-1.5 font-mono text-[9px] uppercase tracking-wideish text-smoke">
                {m.filename ?? m.url.split('/').pop()}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
