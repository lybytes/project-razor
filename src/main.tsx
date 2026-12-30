import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { initAnalyticsIfConsented } from "@/lib/analytics";

// Must run before the first render, not in an App effect: React runs a page's
// effects before its parents', so an event sent as a page opens (signup_completed,
// on the way back from the confirmation email) would be dropped.
initAnalyticsIfConsented();

createRoot(document.getElementById("root")!).render(<App />);
