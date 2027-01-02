import { Link } from "react-router-dom";

export const Footer = () => (
  <footer className="pg-footer">
    <p>© {new Date().getFullYear()} Project Razor</p>
    <nav aria-label="Footer">
      <Link to="/about">About</Link>
      <Link to="/universities">Universities</Link>
      <Link to="/privacy">Privacy</Link>
      <Link to="/terms">Terms</Link>
    </nav>
  </footer>
);
