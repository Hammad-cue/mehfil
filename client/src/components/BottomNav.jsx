import { NavLink, useLocation } from 'react-router-dom';
import { HeartPulse, Film, Music, User } from 'lucide-react';

const TABS = [
  { to: '/', label: 'Mood', icon: HeartPulse, match: (p) => p === '/' || p.startsWith('/tonight') },
  { to: '/watch', label: 'Watch', icon: Film, match: (p) => p.startsWith('/watch') || p.startsWith('/swipe') },
  { to: '/listen', label: 'Listen', icon: Music, match: (p) => p.startsWith('/listen') || p.startsWith('/journey') },
  { to: '/you', label: 'You', icon: User, match: (p) => p.startsWith('/you') },
];

export default function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav className="bottom-nav" aria-label="Main">
      {TABS.map(({ to, label, icon: Icon, match }) => {
        const active = match(pathname);
        return (
          <NavLink key={to} to={to} className={`nav-item${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
            <Icon size={20} strokeWidth={2} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
