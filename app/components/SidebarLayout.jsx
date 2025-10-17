'use client';

import SidebarSkeleton from './SidebarSkeleton';

export default function SidebarLayout({ sidebar, children, width = 280 }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-[280px_minmax(0,1fr)]">
      {/* Reserved sidebar column on lg+ */}
      {sidebar ? (
        <aside className="hidden lg:block border-r border-border bg-white" style={{ width }}>
          {sidebar}
        </aside>
      ) : (
        <SidebarSkeleton width={width} />
      )}
      {/* Main content */}
      <div className="flex min-h-screen flex-col p-6 md:p-8">
        {children}
      </div>
    </div>
  );
}