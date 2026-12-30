import { PageShell } from "@/components/PageShell";
import { PrivacyBody, PRIVACY_TITLE } from "@/components/legal/LegalContent";

const Privacy = () => (
  <PageShell>
    <article className="pg-split">
      <h1 className="pg-legal-title">{PRIVACY_TITLE}</h1>
      <div className="pg-legal-body"><PrivacyBody /></div>
    </article>
  </PageShell>
);

export default Privacy;
