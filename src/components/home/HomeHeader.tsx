import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

export const HomeHeader = () => {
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
      <Link to="/train">Course</Link>
      <Link to="/learn">Library</Link>
      <a href="#questions">Questions</a>
      <Link to="/about">About</Link>
    </>
  );
  const account = !loading && (hasSession ? <Link to="/account">Account</Link> : <Link to="/auth">Sign in</Link>);

  return (
    <header className="hm-bar">
      <Link className="hm-logo" to="/" aria-label="Project Razor home">
        <i className="hm-mark" aria-hidden="true" />
        Razor
      </Link>
      <nav className="hm-nav" aria-label="Main">{links}</nav>
      <div className="hm-actions">
        <span className="hm-account">{account}</span>
        <Link className="hm-btn hm-btn-sm" to="/train/lesson/1-1">Start Course</Link>
        <div className="hm-menu" ref={menuRef}>
          <button ref={toggleRef} type="button" aria-expanded={open} aria-controls="home-menu" onClick={() => setOpen(o => !o)}>
            {open ? "Close" : "Menu"}
          </button>
          {open && (
            <nav id="home-menu" aria-label="Menu" onClick={() => setOpen(false)}>
              {links}
              {account}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
};
