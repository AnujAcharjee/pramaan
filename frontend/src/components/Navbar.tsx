import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ThemeToggle } from './ThemeToggle';
import { PramaanLogo } from './PramaanLogo';
import { ArrowRight, LogOut, FolderKanban, ChevronDown, ChevronRight, Plus, Check, Shield, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Project } from '../types/developer';

export function Navbar() {
  const { isAuthenticated, user, signout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const cleanPath = location.pathname.replace(/\/+$/, '') || '/';
  const isLanding = cleanPath === '/';
  const isDeveloperArea =
    cleanPath === '/developer' ||
    cleanPath.startsWith('/client') ||
    cleanPath === '/create-client';
  const isAccountArea = cleanPath === '/account';
  const hasWorkspace = isAuthenticated && (isDeveloperArea || isAccountArea);

  const [projects, setProjects] = useState<Project[]>([]);
  const [workspaceDropdownOpen, setWorkspaceDropdownOpen] = useState(false);
  const [projectDropdownOpen, setProjectDropdownOpen] = useState(false);
  const [activeClientMeta, setActiveClientMeta] = useState<{
    id: string;
    name: string;
    projectId?: string | null;
  } | null>(null);

  const loadProjects = useCallback(async () => {
    if (!isAuthenticated || !isDeveloperArea) return;
    try {
      const res = await fetch('/api/v1/developer/projects', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects || []);
      }
    } catch {
      // ignore
    }
  }, [isAuthenticated, isDeveloperArea]);

  useEffect(() => {
    loadProjects();
    const handler = () => loadProjects();
    window.addEventListener('pramaan:projects-updated', handler);
    return () => window.removeEventListener('pramaan:projects-updated', handler);
  }, [loadProjects]);

  useEffect(() => {
    const onActiveClient = (e: Event) => {
      const detail = (e as CustomEvent<{ id: string; name: string; projectId?: string | null } | null>).detail;
      setActiveClientMeta(detail);
    };
    window.addEventListener('pramaan:active-client', onActiveClient);
    return () => window.removeEventListener('pramaan:active-client', onActiveClient);
  }, []);

  const selectedProjectId =
    (cleanPath.startsWith('/client/') ? activeClientMeta?.projectId : null) ||
    searchParams.get('project') ||
    projects[0]?.id ||
    null;
  const activeProject = projects.find((p) => p.id === selectedProjectId) || null;
  const hideNavbarRoutes = [
    '/signin',
    '/signup',
    '/oauth/consent',
    '/oauth/authorize',
    '/authorize',
    '/verify',
    '/forgot-password',
    '/reset-password',
  ];

  if (hideNavbarRoutes.includes(cleanPath)) {
    return null;
  }

  return (
    <header className="app-header sticky top-0 z-50 transition-colors">
      <div className={`app-workspace min-h-16 flex items-center justify-between ${isLanding ? 'gap-2' : ''} ${hasWorkspace ? 'app-header-with-workspace' : ''}`}>
        
        {/* Brand Logo with Pramaan 'P' Logo + Auth Platform Project Switcher */}
        <div className={`flex items-center gap-3 min-w-0 ${hasWorkspace ? 'app-header-left' : ''}`}>
          <Link to="/" className="app-header-brand flex items-center shrink-0">
            <PramaanLogo size="md" />
          </Link>

          {hasWorkspace && (
            <div className="app-header-workspace flex items-center gap-1.5 min-w-0">
              <span className="h-5 w-px bg-slate-200 dark:bg-neutral-800 mx-1 hidden sm:block" />

              {/* Workspace Switcher (Developer Hub <-> Account) */}
              <div className="sm:relative">
                <button
                  type="button"
                  onClick={() => {
                    setWorkspaceDropdownOpen((v) => !v);
                    setProjectDropdownOpen(false);
                  }}
                  className={`h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border text-xs sm:text-sm font-semibold transition-all cursor-pointer shrink-0 ${
                    workspaceDropdownOpen
                      ? 'border-[#FF9644] ring-2 ring-[#FF9644]/25 bg-white dark:bg-black text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-neutral-800 bg-slate-50/70 dark:bg-neutral-950 text-slate-800 dark:text-neutral-200 hover:border-slate-300 dark:hover:border-neutral-700'
                  }`}
                >
                  {isAccountArea ? (
                    <User className="w-3.5 h-3.5 text-[#FA812F] shrink-0" />
                  ) : (
                    <Shield className="w-3.5 h-3.5 text-[#FA812F] shrink-0" />
                  )}
                  <span>{isAccountArea ? 'Account' : 'Developer Hub'}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
                      workspaceDropdownOpen ? 'rotate-180 text-[#FA812F]' : ''
                    }`}
                  />
                </button>

                {workspaceDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setWorkspaceDropdownOpen(false)}
                    />
                    <div className="app-dialog absolute left-0 mt-1.5 w-60 z-40 overflow-hidden py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setWorkspaceDropdownOpen(false);
                          if (cleanPath === '/developer') {
                            window.dispatchEvent(new Event('pramaan:reset-section'));
                          } else {
                            navigate(
                              selectedProjectId
                                ? `/developer?project=${encodeURIComponent(selectedProjectId)}`
                                : '/developer',
                            );
                          }
                        }}
                        className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isDeveloperArea
                            ? 'bg-orange-50/80 dark:bg-neutral-900 text-[#FA812F]'
                            : 'text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-900/70'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Shield className="w-4 h-4 text-[#FA812F] shrink-0" />
                          <span className={`text-sm ${isDeveloperArea ? 'font-semibold' : 'font-medium'}`}>
                            Developer Hub
                          </span>
                        </div>
                        {isDeveloperArea && <Check className="w-3.5 h-3.5 text-[#FA812F] shrink-0" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setWorkspaceDropdownOpen(false);
                          if (cleanPath === '/account') {
                            window.dispatchEvent(new Event('pramaan:reset-account-tab'));
                          } else {
                            navigate('/account');
                          }
                        }}
                        className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isAccountArea
                            ? 'bg-orange-50/80 dark:bg-neutral-900 text-[#FA812F]'
                            : 'text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-900/70'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <User className="w-4 h-4 text-[#FA812F] shrink-0" />
                          <span className={`text-sm ${isAccountArea ? 'font-semibold' : 'font-medium'}`}>
                            Account
                          </span>
                        </div>
                        {isAccountArea && <Check className="w-3.5 h-3.5 text-[#FA812F] shrink-0" />}
                      </button>
                    </div>
                  </>
                )}
              </div>

              {isDeveloperArea && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-neutral-700 shrink-0 hidden sm:block" />

                  <div className="sm:relative">
                    <button
                      type="button"
                      onClick={() => {
                        setProjectDropdownOpen((v) => !v);
                        setWorkspaceDropdownOpen(false);
                      }}
                      className={`h-8 inline-flex items-center gap-2 px-2.5 rounded-lg border text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                        projectDropdownOpen
                          ? 'border-[#FF9644] ring-2 ring-[#FF9644]/25 bg-white dark:bg-black text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-neutral-800 bg-slate-50/70 dark:bg-neutral-950 text-slate-800 dark:text-neutral-200 hover:border-slate-300 dark:hover:border-neutral-700'
                      }`}
                    >
                      <FolderKanban className="w-3.5 h-3.5 text-[#FA812F] shrink-0" />
                      <span className="truncate max-w-[130px] sm:max-w-[200px]">
                        {activeProject ? activeProject.name : 'Select a project'}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
                          projectDropdownOpen ? 'rotate-180 text-[#FA812F]' : ''
                        }`}
                      />
                    </button>

                    {projectDropdownOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-30"
                          onClick={() => setProjectDropdownOpen(false)}
                        />
                    <div className="app-dialog absolute left-0 mt-1.5 w-72 z-40 overflow-hidden">
                          <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-neutral-900 flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                              Projects
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setProjectDropdownOpen(false);
                                if (cleanPath === '/developer') {
                                  window.dispatchEvent(new Event('pramaan:open-new-project'));
                                } else {
                                  navigate('/developer?newProject=1');
                                }
                              }}
                              className="text-xs font-semibold text-[#FA812F] hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              New Project
                            </button>
                          </div>
                          <div className="max-h-64 overflow-y-auto py-1">
                            {projects.length === 0 ? (
                              <div className="px-4 py-3 text-xs text-slate-500 dark:text-neutral-400">
                                No projects yet
                              </div>
                            ) : (
                              projects.map((proj) => {
                                const isSelected = proj.id === activeProject?.id;
                                return (
                                  <button
                                    key={proj.id}
                                    type="button"
                                    onClick={() => {
                                      setProjectDropdownOpen(false);
                                      navigate(`/developer?project=${encodeURIComponent(proj.id)}`);
                                    }}
                                    className={`w-full text-left px-3.5 py-2.5 text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                      isSelected
                                        ? 'bg-orange-50/80 dark:bg-neutral-900 font-semibold text-[#FA812F]'
                                        : 'text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-900/70'
                                    }`}
                                  >
                                    <span className="truncate">{proj.name}</span>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <span className="text-[11px] font-mono text-slate-400 dark:text-neutral-500">
                                        {proj.clients?.length ?? proj._count?.clients ?? 0}
                                      </span>
                                      {isSelected && <Check className="w-3.5 h-3.5 text-[#FA812F]" />}
                                    </div>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {cleanPath.startsWith('/client/') && activeClientMeta && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-neutral-700 shrink-0 hidden sm:block" />
                      <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate max-w-[140px] sm:max-w-[200px] hidden sm:inline">
                        {activeClientMeta.name}
                      </span>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* When signed in: strictly remove signin, getstarted, and other nav options per user request */}
        {!isAuthenticated && (
          <nav aria-label="Product navigation" className={`hidden ${isLanding ? 'lg:flex' : 'md:flex'} items-center gap-7 text-sm font-medium text-slate-600 dark:text-neutral-400`}>
            {!isLanding && (
              <a href="/#demo" className="hover:text-[#FA812F] dark:hover:text-[#FA812F] transition-colors">
                Demo
              </a>
            )}
            <a href="/#how-it-works" className="hover:text-[#FA812F] dark:hover:text-[#FA812F] transition-colors">
              How it works
            </a>
            <a href="/#portals" className="hover:text-[#FA812F] dark:hover:text-[#FA812F] transition-colors">
              Consoles
            </a>
            <a href="/#playground" className="hover:text-[#FA812F] dark:hover:text-[#FA812F] transition-colors">
              Implementation
            </a>
            {!isLanding && (
              <a href="/#features" className="hover:text-[#FA812F] dark:hover:text-[#FA812F] transition-colors">
                Why Pramaan
              </a>
            )}
            <Link to="/developer?tab=docs" className="hover:text-[#FA812F] dark:hover:text-[#FA812F] transition-colors">
              Docs
            </Link>
          </nav>
        )}

        {/* Actions & Theme */}
        <div className={`app-header-actions flex shrink-0 items-center ${isLanding ? 'gap-1 sm:gap-3' : 'gap-3'}`}>
          <ThemeToggle />

          {/* When signed in: only keep theme toggle and subtle sign-out/avatar link */}
          {isAuthenticated ? (
            <div className="flex items-center gap-2.5 pl-1">
              <Link
                to="/account"
                className="flex items-center gap-2 p-1 rounded-full border border-slate-200 dark:border-neutral-800 hover:border-[#FA812F] dark:hover:border-[#FA812F] transition-colors"
                title="Account Portal"
              >
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name || 'User Avatar'}
                    className="w-7 h-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-linear-to-br from-[#FF9644] to-[#FA812F] text-white flex items-center justify-center text-xs font-bold">
                    {(user?.name || user?.email || 'U').charAt(0).toUpperCase()}
                  </div>
                )}
              </Link>
              <button
                onClick={signout}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-neutral-800 text-slate-500 dark:text-neutral-400 hover:text-rose-500 hover:border-rose-300 dark:hover:border-rose-800 transition-colors cursor-pointer"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              <Link
                to="/signin"
                className={`${isLanding ? 'inline-flex min-h-11 items-center px-1.5 sm:px-3.5 whitespace-nowrap' : 'hidden sm:inline-flex px-3.5 py-1.5'} text-sm font-semibold text-slate-700 dark:text-neutral-300 hover:text-[#FA812F] dark:hover:text-[#FA812F] rounded-lg hover:bg-slate-50 dark:hover:bg-neutral-900 transition-colors`}
              >
                Sign in
              </Link>

              <Link
                to="/signup"
                className={isLanding ? 'landing-header-cta hidden sm:inline-flex' : 'btn-orange text-xs sm:text-sm px-4 sm:px-5 py-2 font-semibold'}
              >
                <span>Get Started</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </>
          )}
        </div>

      </div>
    </header>
  );
}
