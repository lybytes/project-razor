import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import fallacies from "@/data/fallacies.json";
import biases from "@/data/biases.json";
import badFaith from "@/data/bad-faith.json";

const libraries = [
  {
    title: "Logical Fallacies",
    description: "Errors in reasoning that undermine the logic of an argument. Learn to identify invalid logical structures.",
    link: "/learn/logical-fallacies",
    entries: fallacies,
  },
  {
    title: "Cognitive Biases",
    description: "Systematic patterns of deviation from rationality. Understand how your brain can trick you.",
    link: "/learn/cognitive-biases",
    entries: biases,
  },
  {
    title: "Bad-Faith Arguments",
    description: "Manipulative tactics used to win arguments dishonestly. Recognize and counter disingenuous debate.",
    link: "/learn/bad-faith-arguments",
    entries: badFaith,
  },
];

const Learn = () => (
  <PageShell>
    <h1>Knowledge Library</h1>
    <p className="pg-lede">Explore logical fallacies, cognitive biases, and bad-faith arguments.</p>

    <Link className="pg-find" to="/learn/search">
      <Search aria-hidden="true" />
      Search every entry
    </Link>

    <div className="pg-libraries">
      {libraries.map(({ title, description, link, entries }) => (
        <section className="pg-split" key={link}>
          <div>
            <h2>{title}</h2>
            <p>{description}</p>
            <Link className="rz-textlink" to={link}>See all {entries.length}</Link>
          </div>
          <ul className="pg-names">
            {entries.map(entry => (
              <li key={entry.slug}><Link to={`${link}/${entry.slug}`}>{entry.name}</Link></li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  </PageShell>
);

export default Learn;
