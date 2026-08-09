export default function Loading() {
  return (
    <div className="container-x py-16">
      <div className="skeleton mb-6 h-8 w-52" />
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i}>
            <div className="skeleton aspect-[4/5] w-full" />
            <div className="skeleton mt-3 h-3 w-1/3" />
            <div className="skeleton mt-2 h-4 w-3/4" />
            <div className="skeleton mt-2 h-4 w-1/4" />
          </div>
        ))}
      </div>
    </div>
  );
}
