import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';

export function Layout() {
  const [open, setOpen] = useState(false);

  return (
    <div className="app-shell">
      <Sidebar open={open} onToggle={() => setOpen((v) => !v)} />
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
