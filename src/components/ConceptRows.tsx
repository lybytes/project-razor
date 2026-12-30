import { Link } from "react-router-dom";

export interface ConceptRow {
  name: string;
  text: string;
  to: string;
  /** Small line under the name: other names, or which library it's from. */
  note?: string;
}

/* Tactics as a scannable list: name on the left, what it is on the right. */
export const ConceptRows = ({ rows }: { rows: ConceptRow[] }) => (
  <ul className="pg-rows">
    {rows.map(row => (
      <li key={row.to}>
        <Link to={row.to}>
          <div>
            <h3>{row.name}</h3>
            {row.note && <p>{row.note}</p>}
          </div>
          <p>{row.text}</p>
        </Link>
      </li>
    ))}
  </ul>
);
