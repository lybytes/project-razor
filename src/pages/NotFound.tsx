import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { PageShell } from "@/components/PageShell";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <PageShell>
      <h1>Page not found</h1>
      <p className="pg-lede">There&apos;s nothing at this address. It may have moved, or the link may be wrong.</p>
      <div className="pg-row pg-gap">
        <Link className="rz-btn" to="/">Return to Home</Link>
        <Link className="rz-btn rz-btn-quiet" to="/learn">Browse the Library</Link>
      </div>
    </PageShell>
  );
};

export default NotFound;
