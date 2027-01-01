import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth';
import Icon, { Logo } from './icons';

const SIMULATORS = [
  ['/replace', 'Page replacement', 'replace'],
  ['/paging', 'Paging + TLB', 'paging'],
  ['/contig', 'Allocation', 'contig'],
];
const SAVED = [
  ['/history', 'History', 'history'],
  ['/traces', 'Saved traces', 'traces'],
];

const Links = ({ items }) => items.map(([to, label, icon]) => (
  <NavLink key={to} to={to}><Icon name={icon} />{label}</NavLink>
));

export default function Layout() {
  const { email, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <div className="app">
      <header className={open ? 'sidebar open' : 'sidebar'}>
        <span className="brand"><Logo />MemLab</span>
        <button className="menu-btn" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
          <Icon name={open ? 'close' : 'menu'} />
        </button>
        <nav className="nav" aria-label="Main" onClick={() => setOpen(false)}>
          <Links items={SIMULATORS} />
          <hr />
          <Links items={SAVED} />
        </nav>
        <div className="user">
          <span className="email" title={email}>{email}</span>
          <button className="logout" onClick={signOut}><Icon name="logout" />Log out</button>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
