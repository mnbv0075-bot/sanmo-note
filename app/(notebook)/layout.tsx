import Link from "next/link";
import type { ReactNode } from "react";
import { OfflineReady } from "@/components/install-app";
import { Nav } from "@/components/nav";
import { Theme } from "@/components/theme";

export default function NotebookLayout({ children }: { children: ReactNode }) {
  return (
    <Theme>
      <OfflineReady />
      <div className="shell">
      <header className="top">
        <div className="top-inner">
          <Link href="/" className="brand">산모수첩</Link>
          <Nav />
        </div>
      </header>
      <main className="page">{children}</main>
      </div>
    </Theme>
  );
}
