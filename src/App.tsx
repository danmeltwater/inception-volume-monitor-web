import { Link, NavLink, Route, Routes } from 'react-router-dom';
import DashboardPage from './pages/DashboardPage';
import ProviderPage from './pages/ProviderPage';
import TopDropsPage from './pages/TopDropsPage';
import AdminPage from './pages/AdminPage';
import CronPage from './pages/CronPage';
import HealthBadge from './components/HealthBadge';

const navLink = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-1.5 rounded-md text-sm font-medium ${
    isActive ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-200'
  }`;

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-4">
          <Link to="/" className="text-lg font-semibold text-slate-900">
            Inception Volume Monitor
          </Link>
          <nav className="flex gap-1 ml-4">
            <NavLink to="/" end className={navLink}>Dashboard</NavLink>
            <NavLink to="/top-drops" className={navLink}>Top Drops</NavLink>
            <NavLink to="/cron" className={navLink}>Cron</NavLink>
            <NavLink to="/admin" className={navLink}>Admin</NavLink>
          </nav>
          <div className="ml-auto"><HealthBadge /></div>
        </div>
      </header>
      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/providers/:provider" element={<ProviderPage />} />
            <Route path="/top-drops" element={<TopDropsPage />} />
            <Route path="/cron" element={<CronPage />} />
            <Route path="/admin" element={<AdminPage />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
