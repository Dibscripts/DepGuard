
import type { ReactNode } from "react";
import { Suspense } from "react";

import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Suspense
        fallback={
          <aside className="hidden h-screen w-64 shrink-0 border-r border-border bg-surface md:block" />
        }
      >
        <Sidebar />
      </Suspense>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <Suspense
          fallback={
            <header className="h-[72px] shrink-0 border-b border-border bg-background" />
          }
        >
          <Topbar />
        </Suspense>

        <main className="min-h-0 flex-1 overflow-y-auto px-5 py-8 sm:px-8 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
