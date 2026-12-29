import { useState, useEffect, type MouseEvent, type ReactNode } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import fallacies from "@/data/fallacies.json";
import biases from "@/data/biases.json";
import badFaith from "@/data/bad-faith.json";
import type { Concept } from "@/data/concepts";
import { ConceptExampleCard } from "@/components/ConceptExampleCard";
import { PracticeThisLink } from "@/components/PracticeThisLink";
import { InlineMarkdown } from "@/components/InlineMarkdown";
import { PageShell } from "@/components/PageShell";

type Bias = (typeof biases)[number];

interface Section {
  id: string;
  /** Short name for the "On this page" list. */
  title: string;
  heading: string;
  body: ReactNode;
}

const Paragraphs = ({ text }: { text: string }) => (
  <div className="pg-prose">
    {text.split("\n\n").map((para, i) => <p key={i}><InlineMarkdown text={para} /></p>)}
  </div>
);

const Numbered = ({ points }: { points: string[] }) => (
  <ol className="pg-numbers">
    {points.map((point, i) => <li key={i}><span><InlineMarkdown text={point} /></span></li>)}
  </ol>
);

const avoidance = (points?: string[]): Section[] =>
  points?.length
    ? [{ id: "avoidance", title: "How to avoid it", heading: "How to avoid it", body: <Numbered points={points} /> }]
    : [];

const conceptSections = (item: Concept): Section[] => [
  {
    id: "overview",
    title: "Overview",
    heading: "What is it?",
    body: (
      <>
        <p className="pg-big"><InlineMarkdown text={item.oneLiner} /></p>
        <Paragraphs text={item.deepDive} />
      </>
    ),
  },
  ...(item.validUses?.length || item.exception
    ? [{
        id: "valid-uses",
        title: "When it's not a fallacy",
        heading: "When it's not a fallacy",
        body: (
          <>
            {item.exception && <Paragraphs text={item.exception} />}
            {item.validUses?.length ? <Numbered points={item.validUses} /> : null}
          </>
        ),
      }]
    : []),
  { id: "how-to-spot", title: "How to spot it", heading: "How to spot it", body: <Numbered points={item.howToSpot} /> },
  {
    id: "examples",
    title: "Examples",
    heading: "See it in action",
    body: (
      <div className="pg-examples divide-y divide-border">
        {item.examples.map((example, i) => <ConceptExampleCard key={i} example={example} index={i} />)}
      </div>
    ),
  },
  {
    id: "refutation",
    title: "Ways to respond",
    heading: "Ways to respond",
    body: (
      <div className="pg-replies">
        {item.refutation.map((point, i) => (
          <div key={i}>
            <h3>{point.title || <InlineMarkdown text={point.text} />}</h3>
            {point.title && <p><InlineMarkdown text={point.text} /></p>}
            <blockquote>&ldquo;<InlineMarkdown text={point.comeback} />&rdquo;</blockquote>
          </div>
        ))}
      </div>
    ),
  },
  ...avoidance(item.avoidance),
];

/* Cognitive biases still use the legacy string-based schema. */
const biasSections = (bias: Bias): Section[] => [
  { id: "overview", title: "Overview", heading: "What is it?", body: <Paragraphs text={bias.explanation} /> },
  { id: "examples", title: "Examples", heading: "See it in action", body: <Numbered points={bias.examples} /> },
  { id: "refutation", title: "How to counter", heading: "How to counter it", body: <Numbered points={bias.refutation} /> },
  ...avoidance(bias.avoidance),
];

const ItemDetail = () => {
  const { type, slug } = useParams();
  const navigate = useNavigate();

  const bias = type === "cognitive-biases" ? biases.find((b) => b.slug === slug) : undefined;
  const source = type === "logical-fallacies" ? fallacies : type === "bad-faith-arguments" ? badFaith : [];
  const item = (source as Concept[]).find((c) => c.slug === slug);
  const found = !!(item || bias);

  useEffect(() => {
    if (!found) navigate("/learn");
  }, [found, navigate]);

  if (bias) {
    return <Entry key={bias.slug} name={bias.name} slug={bias.slug} category="Cognitive Bias" backLink="/learn/cognitive-biases" sections={biasSections(bias)} />;
  }
  if (!item) return null;

  return (
    <Entry
      key={item.slug}
      name={item.name}
      slug={item.slug}
      aka={item.aka}
      hook={item.hook}
      category={type === "logical-fallacies" ? "Logical Fallacy" : "Bad-Faith Tactic"}
      backLink={`/learn/${type}`}
      sections={conceptSections(item)}
    />
  );
};

interface EntryProps {
  name: string;
  slug: string;
  category: string;
  backLink: string;
  aka?: string[];
  hook?: string;
  sections: Section[];
}

const Entry = ({ name, slug, category, backLink, aka = [], hook, sections }: EntryProps) => {
  const [activeId, setActiveId] = useState(sections[0].id);
  const ids = sections.map(s => s.id).join(" ");

  // The section crossing a line a quarter of the way down is the current one.
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.find(e => e.isIntersecting);
        if (hit) setActiveId(hit.target.id);
      },
      { rootMargin: "-25% 0px -74% 0px" }
    );
    ids.split(" ").forEach(id => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids]);

  const goTo = (e: MouseEvent, id: string) => {
    e.preventDefault();
    // Smooth or instant is decided in CSS, which respects reduced motion.
    document.getElementById(id)?.scrollIntoView();
    window.history.replaceState(window.history.state, "", `#${id}`);
  };

  return (
    <PageShell>
      <p className="pg-back"><Link className="rz-textlink" to={backLink}>Back to {category} Library</Link></p>
      <h1>{name}</h1>
      <p className="pg-lede">
        {category}
        {aka.length > 0 && <>. Also known as {aka.join(", ")}</>}
      </p>

      <div className="pg-entry">
        <nav className="pg-toc" aria-label="On this page">
          {sections.map(({ id, title }) => (
            <a key={id} href={`#${id}`} aria-current={id === activeId ? "true" : undefined} onClick={(e) => goTo(e, id)}>
              {title}
            </a>
          ))}
        </nav>

        <article>
          {hook && <blockquote className="pg-hook">&ldquo;{hook}&rdquo;</blockquote>}
          {sections.map(({ id, heading, body }) => (
            <section key={id} id={id} className="pg-section">
              <h2>{heading}</h2>
              {body}
            </section>
          ))}
          <div className="pg-end"><PracticeThisLink slug={slug} /></div>
        </article>
      </div>
    </PageShell>
  );
};

export default ItemDetail;
