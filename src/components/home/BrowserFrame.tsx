import type { ReactNode } from "react";

interface BrowserFrameProps {
  url: string;
  label: string;
  className?: string;
  children: ReactNode;
}

export const BrowserFrame = ({ url, label, className = "", children }: BrowserFrameProps) => (
  <div className={`rz-frame ${className}`} role="group" aria-label={label}>
    <div className="rz-chrome" aria-hidden="true">
      <span className="rz-dots"><i /><i /><i /></span>
      <span>{url}</span>
    </div>
    {children}
  </div>
);
