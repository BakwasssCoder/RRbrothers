import type { Metadata } from 'next';
import { Oswald, Inter } from 'next/font/google';
import { requireAdmin } from '@/lib/admin/guard';
import { AdminSidebar } from '@/components/admin/sidebar';

export const metadata: Metadata = { title: 'Admin · RR BROTHERS', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireAdmin();
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <AdminSidebar email={profile.email ?? ''} name={profile.full_name ?? 'Admin'} />
      <div className="min-w-0 pb-20 lg:pb-0">{children}</div>
    </div>
  );
}
