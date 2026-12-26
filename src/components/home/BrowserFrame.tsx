import type { ReactNode } from "react";

interface BrowserFrameProps {
  url: string;
  label: string;
  className?: string;
  children: ReactNode;
}

export const BrowserFrame = ({ url, label, className = "", children }: BrowserFrameProps) => (
  <div className={`hm-frame ${className}`} role="group" aria-label={label}>
    <div className="hm-chrome" aria-hidden="true">
      <span className="hm-dots"><i /><i /><i /></span>
      <span>{url}</span>
    </div>
    {children}
  </div>
);
