import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { useState } from "react";
import { ConceptRows } from "@/components/ConceptRows";
import { PageShell } from "@/components/PageShell";
import type { Concept } from "@/data/concepts";

interface ConceptLibraryListProps {
  title: string;
  /** What the entries are called, e.g. "fallacies". */
  noun: string;
  description: string;
  concepts: Pick<Concept, "name" | "slug" | "oneLiner" | "aka">[];
  basePath: string;
}

const ConceptLibraryList = ({ title, noun, description, concepts, basePath }: ConceptLibraryListProps) => {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();

  const filtered = concepts.filter(c =>
    [c.name, c.oneLiner, ...c.aka].some(text => text.toLowerCase().includes(query))
  );

  return (
    <PageShell>
      <p className="pg-back"><Link className="rz-textlink" to="/learn">Back to Library</Link></p>
      <h1>{title}</h1>
      <p className="pg-lede">{concepts.length} {noun}. {description}</p>

      <label className="pg-find">
        <Search aria-hidden="true" />
        <input
          type="search"
          aria-label={`Search ${noun}`}
          placeholder={`Search ${noun}...`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>

      {filtered.length > 0 ? (
        <ConceptRows
          rows={filtered.map(c => ({
            name: c.name,
            text: c.oneLiner,
            to: `${basePath}/${c.slug}`,
            note: c.aka.length > 0 ? `Also known as ${c.aka.slice(0, 3).join(", ")}` : undefined,
          }))}
        />
      ) : (
        <p className="pg-empty">No results for &ldquo;{search}&rdquo;</p>
      )}
    </PageShell>
  );
};

export default ConceptLibraryList;
