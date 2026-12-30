import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

interface SiteHeaderProps {
  /** Hidden where the page itself has the next action (course, forms). */
  showStart?: boolean;
}

export const SiteHeader = ({ showStart = true }: SiteHeaderProps) => {
  const { pathname } = useLocation();
  const { hasSession, loading } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  const links = (
    <>
      <NavLink to="/train">Course</NavLink>
      <NavLink to="/learn">Library</NavLink>
      {pathname === "/" ? <a href="#questions">Questions</a> : <Link to="/#questions">Questions</Link>}
      <NavLink to="/about">About</NavLink>
    </>
  );
  const account = !loading && (hasSession ? <NavLink to="/account">Account</NavLink> : <NavLink to="/auth">Sign in</NavLink>);

  return (
    <header className="rz-bar">
      <Link className="rz-logo" to="/" aria-label="Project Razor home">
        <i className="rz-mark" aria-hidden="true" />
        Razor
      </Link>
      <nav className="rz-nav" aria-label="Main">{links}</nav>
      <div className="rz-actions">
        <span className="rz-account">{account}</span>
        {showStart && <Link className="rz-btn rz-btn-sm" to="/train/lesson/1-1">Start Course</Link>}
        <div className="rz-menu" ref={menuRef}>
          <button ref={toggleRef} type="button" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(o => !o)}>
            {open ? "Close" : "Menu"}
          </button>
          {open && (
            <nav id="site-menu" aria-label="Menu" onClick={() => setOpen(false)}>
              {links}
              {account}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
};
