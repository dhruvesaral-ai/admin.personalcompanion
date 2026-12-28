import { useEffect, useState, type ReactNode } from 'react';
import {
  AudioLines,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/looks', label: 'Looks', icon: Sparkles, end: false },
  { to: '/voices', label: 'Voices', icon: AudioLines, end: false },
  { to: '/users', label: 'Users', icon: Users, end: false },
  { to: '/playground', label: 'Playground', icon: MessageSquare, end: false },
];

export function Shell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const identity = user?.email ?? user?.phone ?? 'Admin';

  useEffect(() => {
    if (!menuOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-left">
            <NavLink to="/" className="wordmark" aria-label="Personal Companion Admin home">
              <Sparkles size={18} aria-hidden="true" />
              <span>Personal Companion</span>
            </NavLink>

            <nav className="topbar-nav" aria-label="Primary navigation">
              {navItems.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="topbar-right">
            <span className="admin-identity" title={identity}>
              {identity}
            </span>
            <button
              type="button"
              className="btn btn--signout btn--sm desktop-signout"
              onClick={() => void logout()}
            >
              <LogOut size={15} aria-hidden="true" />
              <span>Sign out</span>
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--icon mobile-menu-btn"
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <div
        className={`mobile-backdrop${menuOpen ? ' is-open' : ''}`}
        aria-hidden={!menuOpen}
        onClick={() => setMenuOpen(false)}
      />

      <aside
        className={`mobile-sidebar${menuOpen ? ' is-open' : ''}`}
        aria-label="Mobile navigation"
        aria-hidden={!menuOpen}
        inert={!menuOpen}
      >
        <div className="mobile-sidebar-header">
          <span className="mobile-sidebar-identity" title={identity}>
            {identity}
          </span>
          <button
            type="button"
            className="btn btn--ghost btn--icon"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav className="mobile-sidebar-nav">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mobile-sidebar-footer">
          <button
            type="button"
            className="btn btn--signout"
            style={{ width: '100%' }}
            onClick={() => {
              setMenuOpen(false);
              void logout();
            }}
          >
            <LogOut size={15} aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <main className="page-main">{children}</main>
    </div>
  );
}
