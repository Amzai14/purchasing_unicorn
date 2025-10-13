'use client';

export default function SidebarSkeleton({ width = 280, items = 6 }) {
  return (
    <aside
      className="hidden lg:block border-r border-border bg-white"
      style={{ width }}
      aria-hidden="true"
    >
      <div className="p-4 animate-pulse">
        <div className="h-10 w-32 bg-gray-200 rounded mb-6" />
        <div className="space-y-2">
          {Array.from({ length: items }).map((_, i) => (
            <div key={i} className="h-8 w-full bg-gray-200 rounded" />
          ))}
        </div>
      </div>
    </aside>
  );
}