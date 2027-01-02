import { PageShell } from "@/components/PageShell";
import { TermsBody, TERMS_TITLE } from "@/components/legal/LegalContent";

const Terms = () => (
  <PageShell>
    <article className="pg-split">
      <h1 className="pg-legal-title">{TERMS_TITLE}</h1>
      <div className="pg-legal-body"><TermsBody /></div>
    </article>
  </PageShell>
);

export default Terms;
