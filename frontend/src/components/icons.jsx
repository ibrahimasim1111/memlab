// Small line icons drawn in code, so they look the same on every computer.
const PATHS = {
  replace: 'M4 5h6v6H4zM14 13h6v6h-6zM14 5h3a3 3 0 0 1 3 3v1M10 19H7a3 3 0 0 1-3-3v-1',
  paging: 'M4 4h6v4H4zM4 10h6v4H4zM4 16h6v4H4zM14 7h6v10h-6zM10 12h4',
  contig: 'M3 8h18v8H3zM9 8v8M15 8v8',
  history: 'M12 8v4l3 2M4 12a8 8 0 1 0 2.5-5.8L4 8.5M4 4v4.5h4.5',
  traces: 'M6 4h12v16l-6-4-6 4z',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18',
  logout: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
  first: 'M6 5v14M18 6l-8 6 8 6z',
  prev: 'M16 6l-8 6 8 6z',
  next: 'M8 6l8 6-8 6z',
  last: 'M18 5v14M6 6l8 6-8 6z',
  play: 'M8 5l11 7-11 7z',
  pause: 'M8 5v14M16 5v14',
};

export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

// The MemLab mark: three frames, one of them just loaded.
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" aria-hidden="true">
      <rect x="2" y="2" width="28" height="8" rx="2" fill="#ffc53d" />
      <rect x="2" y="12" width="28" height="8" rx="2" fill="#7fc4cf" />
      <rect x="2" y="22" width="28" height="8" rx="2" fill="#7fc4cf" opacity=".45" />
    </svg>
  );
}
