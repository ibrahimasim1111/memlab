import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth';

const LINKS = [
  ['/replace', 'Page replacement'],
  ['/paging', 'Paging + TLB'],
  ['/contig', 'Allocation'],
  ['/history', 'History'],
  ['/traces', 'Saved traces'],
];

export default function Layout() {
  const { email, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <div className="app">
      <header className="topbar">
        <span className="brand">MemLab</span>
        <button className="menu-btn" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>☰</button>
        <nav className={open ? 'nav open' : 'nav'} onClick={() => setOpen(false)}>
          {LINKS.map(([to, label]) => (
            <NavLink key={to} to={to}>{label}</NavLink>
          ))}
        </nav>
        <div className="user">
          <span className="email" title={email}>{email}</span>
          <button className="link" onClick={signOut}>Log out</button>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
