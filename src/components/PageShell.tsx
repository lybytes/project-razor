import type { ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { SiteHeader } from "@/components/razor/SiteHeader";
import "@/components/razor/page.css";

interface PageShellProps {
  children: ReactNode;
  /** Off where the page has its own next action, e.g. sign-in. */
  showStart?: boolean;
}

/* Page frame for everything outside the homepage and the course. */
export const PageShell = ({ children, showStart = true }: PageShellProps) => (
  <div className="rz pg">
    <SiteHeader showStart={showStart} />
    <main className="pg-main">{children}</main>
    <Footer />
  </div>
);
