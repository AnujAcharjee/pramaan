import { ExternalLink } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { PramaanLogo } from './PramaanLogo';

const currentYear = new Date().getFullYear();

export function Footer() {
  const location = useLocation();
  const cleanPath = location.pathname.replace(/\/+$/, '') || '/';
  const hideFooterRoutes = [
    '/signin',
    '/signup',
    '/oauth/consent',
    '/oauth/authorize',
    '/authorize',
    '/verify',
    '/forgot-password',
    '/reset-password',
  ];

  if (hideFooterRoutes.includes(cleanPath)) {
    return null;
  }

  return (
    <footer className="border-t border-slate-200 dark:border-neutral-800 bg-white dark:bg-black py-6 transition-colors">
      <div className="app-workspace flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-neutral-400">
        <PramaanLogo size="sm" withText={true} />

        {/* Center/Right: Protocol & Resource Links */}
        <div className="flex flex-wrap items-center justify-center gap-5">
          <Link to="/developer?tab=docs" className="hover:text-[#FA812F] transition-colors font-medium">
            Documentation
          </Link>
          <a
            href="/.well-known/openid-configuration"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#FA812F] transition-colors font-mono"
          >
            OIDC Discovery
          </a>
          <a
            href="/.well-known/jwks.json"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#FA812F] transition-colors font-mono"
          >
            JWKS
          </a>
          <a
            href="https://github.com/anuj304/Pramaan-IdP"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#FA812F] transition-colors inline-flex items-center gap-1 font-medium"
          >
            <span>GitHub</span>
            <ExternalLink className="w-3 h-3 opacity-70" />
          </a>
        </div>

        {/* Copyright */}
        <div className="text-slate-400 dark:text-neutral-500">
          © {currentYear} Pramaan
        </div>
      </div>
    </footer>
  );
}
