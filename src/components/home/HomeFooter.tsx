import { Link } from "react-router-dom";

export const HomeFooter = () => (
  <footer className="hm-footer">
    <div className="hm-footer-links">
      <nav aria-labelledby="footer-course">
        <h2 id="footer-course">Course</h2>
        <Link to="/train/lesson/1-1">Lesson 1</Link>
        <Link to="/train">All lessons</Link>
      </nav>
      <nav aria-labelledby="footer-library">
        <h2 id="footer-library">Library</h2>
        <Link to="/learn/logical-fallacies">Logical fallacies</Link>
        <Link to="/learn/cognitive-biases">Cognitive biases</Link>
        <Link to="/learn/bad-faith-arguments">Bad-faith tactics</Link>
      </nav>
      <nav aria-labelledby="footer-razor">
        <h2 id="footer-razor">Razor</h2>
        <Link to="/about">About</Link>
        <Link to="/privacy">Privacy</Link>
        <Link to="/terms">Terms</Link>
      </nav>
    </div>
    <p className="hm-wordmark" aria-hidden="true">Project Razor</p>
    <div className="hm-footnote">
      <p>© {new Date().getFullYear()} Project Razor</p>
      <p>For people aged 16 and over.</p>
    </div>
  </footer>
);
