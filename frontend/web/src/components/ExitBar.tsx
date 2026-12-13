import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, X, User } from 'lucide-react';
import { wrap } from '../lib/portal';

/** Slim bar on portal pages (partner, staff) so people can always go back or leave to the main website. */
export default function ExitBar({ label, account = false }: { label: string; account?: boolean }) {
  const navigate = useNavigate();
  const back = () => {
    // react-router keeps the position in history.state.idx; 0 means this page was opened directly
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1); else navigate('/');
  };
  return (
    <div className="border-b border-line bg-white">
      <div className={`${wrap} flex h-12 items-center gap-2`}>
        <button type="button" onClick={back} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-ink hover:bg-[#F5F8FB]">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
        <span className="truncate text-sm font-bold text-[#1A5FA8]">{label}</span>
        <span className="ml-auto flex items-center gap-1">
          {account && (
            <Link to="/account" className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-ink hover:bg-[#F5F8FB] sm:inline-flex">
              <User className="h-4 w-4" /> My account
            </Link>
          )}
          <Link to="/" className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-ink ring-1 ring-line hover:bg-[#F5F8FB]">
            <X className="h-4 w-4" /> Exit to website
          </Link>
        </span>
      </div>
    </div>
  );
}
