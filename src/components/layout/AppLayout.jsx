import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

/**
 * Layout chính: Sidebar cố định + Header + Main content (Outlet)
 * Mobile: Sidebar ẩn, mở qua hamburger → Sheet overlay
 */
export function AppLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* ─── Desktop Sidebar (cố định, ẩn trên mobile) ─────────────── */}
      <aside className="hidden w-[280px] shrink-0 border-r border-border md:flex md:flex-col">
        <Sidebar />
      </aside>

      {/* ─── Mobile Sidebar (Sheet overlay) ─────────────────────────── */}
      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetContent
          side="left"
          className="w-[280px] p-0 bg-sidebar"
          showCloseButton={false}
        >
          {/* SheetTitle cho accessibility (screen readers) */}
          <SheetTitle className="sr-only">Menu điều hướng</SheetTitle>
          <Sidebar onClose={() => setIsMobileMenuOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* ─── Main content area ───────────────────────────────────────── */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <Header onMenuToggle={() => setIsMobileMenuOpen(true)} />

        <main className="flex-1 overflow-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
