import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { useState } from "react";
import { ConceptRows } from "@/components/ConceptRows";
import { PageShell } from "@/components/PageShell";
import fallacies from "@/data/fallacies.json";
import biases from "@/data/biases.json";
import badFaith from "@/data/bad-faith.json";

const allItems = [
  ...fallacies.map(f => ({ name: f.name, text: f.oneLiner, aka: f.aka, note: "Logical Fallacy", to: `/learn/logical-fallacies/${f.slug}` })),
  ...biases.map(b => ({ name: b.name, text: b.explanation, aka: [] as string[], note: "Cognitive Bias", to: `/learn/cognitive-biases/${b.slug}` })),
  ...badFaith.map(bf => ({ name: bf.name, text: bf.oneLiner, aka: bf.aka as string[], note: "Bad-Faith Tactic", to: `/learn/bad-faith-arguments/${bf.slug}` })),
];

const LearnSearch = () => {
  const [search, setSearch] = useState("");

  const query = search.trim().toLowerCase();
  const filtered = query
    ? allItems.filter(item => [item.name, item.text, ...item.aka].some(text => text.toLowerCase().includes(query)))
    : [];

  return (
    <PageShell>
      <p className="pg-back"><Link className="rz-textlink" to="/learn">Back to Library</Link></p>
      <h1>Search the Library</h1>
      <p className="pg-lede">Search across {allItems.length} fallacies, biases, and bad-faith arguments</p>

      <label className="pg-find">
        <Search aria-hidden="true" />
        <input
          type="search"
          aria-label="Search the Library"
          placeholder="Try ad hominem or gaslighting"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoFocus
        />
      </label>

      <p className="pg-count" role="status">
        {query ? `${filtered.length} result${filtered.length !== 1 ? "s" : ""} found` : ""}
      </p>
      {filtered.length > 0 && <ConceptRows rows={filtered} />}
    </PageShell>
  );
};

export default LearnSearch;
