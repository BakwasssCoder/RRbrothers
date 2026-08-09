import { EmptyState } from '@/components/ui/empty-state';

export default function NotFound() {
  return (
    <div className="container-x">
      <EmptyState
        title="This page doesn't exist."
        copy="The issue you're looking for was never printed. Try the archive instead."
        ctaLabel="Back to the Store" ctaUrl="/" />
    </div>
  );
}
