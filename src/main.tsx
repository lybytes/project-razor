import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { initAnalyticsIfConsented } from "@/lib/analytics";

// Must run before the first render, not in an App effect: React runs child
// effects before parent ones, so any event a page fires on mount (such as
// signup_completed on the email-confirmation landing) would be dropped.
initAnalyticsIfConsented();

createRoot(document.getElementById("root")!).render(<App />);
