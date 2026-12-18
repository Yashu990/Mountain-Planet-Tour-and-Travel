import { Link, Navigate } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { wrap } from '../lib/portal';
import AdminWorkspace from '../components/admin/AdminWorkspace';

/** Staff admin dashboard: only for profiles with role = 'admin'. The database enforces this too. */
export default function AdminPage() {
  const { enabled, user, loading } = useAuth();

  if (!enabled) return <Navigate to="/" replace />;
  if (loading) return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-8 w-8 animate-spin text-[#dc354b]" /></div>;
  if (!user) return <Navigate to="/login?next=/admin" replace />;
  if (user.role !== 'admin') {
    return (
      <div className={`${wrap} py-20`}>
        <div className="mx-auto flex max-w-lg items-start gap-4 rounded-2xl bg-white p-6 shadow-card ring-1 ring-line">
          <ShieldAlert className="h-7 w-7 shrink-0 text-red-700" />
          <div><h1 className="text-lg font-bold text-ink">Staff only</h1><p className="mt-1 text-ink-soft">This page is for the Mountain Planet team. <Link to="/account" className="font-semibold text-[#dc354b] underline">Go to my account</Link></p></div>
        </div>
      </div>
    );
  }
  return <AdminWorkspace />;
}
