import { useState } from "react";
import {
  getAnalyticsConsent,
  isAnalyticsConfigured,
  setAnalyticsConsent,
} from "@/lib/analytics";

export const AnalyticsConsentBanner = () => {
  const [decided, setDecided] = useState(() => getAnalyticsConsent() !== null);

  if (!isAnalyticsConfigured() || decided) return null;

  const decide = (granted: boolean) => {
    setAnalyticsConsent(granted);
    setDecided(true);
  };

  return (
    <div
      role="dialog"
      aria-label="Analytics consent"
      className="rz-consent"
    >
      <p>
        We use privacy-respecting product analytics to understand how people move through the course.
        No session recording, no ad tracking. You can decline and still use Project Razor.
      </p>
      <div>
        <button type="button" className="rz-btn rz-btn-sm" onClick={() => decide(false)}>Decline</button>
        <button type="button" className="rz-btn rz-btn-sm" onClick={() => decide(true)}>Accept</button>
      </div>
    </div>
  );
};
