import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  FolderKanban,
  KeyRound,
  Palette,
  Settings,
  BookOpen,
  ChevronDown,
  Copy,
  Check,
  ExternalLink,
  Search,
  X,
  Layers,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  getApplicationTypeLabel,
  type Project,
  type ProjectClient,
} from '../types/developer';
import { CreateOAuthClientModal } from '../components/developer/CreateOAuthClientModal';
import { ProjectBrandingSection } from '../components/developer/ProjectBrandingSection';
import { ProjectSettingsSection } from '../components/developer/ProjectSettingsSection';
import {
  DeveloperDocsSection,
  getDocIcon,
} from '../components/developer/DeveloperDocsSection';
import { DOCS_LIST } from '../data/docsConfig';

type WorkspaceSection = 'clients' | 'branding' | 'settings' | 'docs';

interface DeveloperPageProps {
  openCreateModal?: boolean;
}

export function DeveloperPage({ openCreateModal = false }: DeveloperPageProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const paramProjectId = searchParams.get('project');
  const activeProject =
    projects.find((p) => p.id === paramProjectId) || projects[0] || null;
  const selectedProjectId = activeProject?.id || paramProjectId || null;

  const rawTab = searchParams.get('tab');
  const activeSection: WorkspaceSection =
    rawTab === 'branding' || rawTab === 'settings' || rawTab === 'docs'
      ? rawTab
      : 'clients';
  const activeDocSlug = searchParams.get('doc') || 'get-started';

  const [docsDropdownOpen, setDocsDropdownOpen] = useState<boolean>(
    activeSection === 'docs',
  );

  // Create Project Modal
  const [showCreateProjectModal, setShowCreateProjectModal] = useState(
    searchParams.get('newProject') === '1',
  );
  const [newProjectName, setNewProjectName] = useState('');
  const [creatingProject, setCreatingProject] = useState(false);

  // Create Client Modal
  const [showCreateClientModal, setShowCreateClientModal] = useState(openCreateModal);

  // Clients table search & copy state
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const navigateWorkspace = useCallback(
    (opts: { projectId?: string | null; section?: WorkspaceSection; docSlug?: string }) => {
      const next = new URLSearchParams();
      const proj = opts.projectId !== undefined ? opts.projectId : selectedProjectId;
      const sec = opts.section !== undefined ? opts.section : activeSection;
      const doc = opts.docSlug !== undefined ? opts.docSlug : activeDocSlug;

      if (proj) next.set('project', proj);
      if (sec !== 'clients') next.set('tab', sec);
      if (sec === 'docs' && doc && doc !== 'get-started') next.set('doc', doc);
      setSearchParams(next, { replace: true });
    },
    [selectedProjectId, activeSection, activeDocSlug, setSearchParams],
  );

  const fetchDeveloperData = useCallback(async () => {
    setLoading(true);
    try {
      const projRes = await fetch('/api/v1/developer/projects', { credentials: 'include' });

      if (projRes.ok) {
        const projData = await projRes.json();
        const loadedProjects: Project[] = projData.projects || [];
        setProjects(loadedProjects);
      }
    } catch {
      showToast('error', 'Failed to load developer workspace');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate(
        `/signin?redirect=${encodeURIComponent(`${window.location.pathname}${window.location.search}`)}`,
      );
      return;
    }
    if (isAuthenticated) {
      fetchDeveloperData();
    }
  }, [authLoading, isAuthenticated, navigate, fetchDeveloperData]);

  useEffect(() => {
    if (searchParams.get('newProject') === '1') {
      setShowCreateProjectModal(true);
    }
    if (searchParams.get('tab') === 'docs') {
      setDocsDropdownOpen(true);
    }
  }, [searchParams]);

  useEffect(() => {
    const openNewProject = () => setShowCreateProjectModal(true);
    const resetSection = () => {
      setDocsDropdownOpen(false);
      navigateWorkspace({ section: 'clients' });
    };
    window.addEventListener('pramaan:open-new-project', openNewProject);
    window.addEventListener('pramaan:reset-section', resetSection);
    return () => {
      window.removeEventListener('pramaan:open-new-project', openNewProject);
      window.removeEventListener('pramaan:reset-section', resetSection);
    };
  }, [navigateWorkspace]);

  const handleSelectSection = (section: WorkspaceSection) => {
    if (section !== 'docs') {
      setDocsDropdownOpen(false);
    }
    navigateWorkspace({ section });
  };

  const handleSelectDoc = (slug: string) => {
    setDocsDropdownOpen(true);
    navigateWorkspace({ section: 'docs', docSlug: slug });
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;

    setCreatingProject(true);
    try {
      const res = await fetch('/api/v1/developer/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name: newProjectName.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('error', data.message || data.error?.message || 'Failed to create project');
        return;
      }

      const created: Project = data.project;
      setProjects((prev) => [created, ...prev]);
      setNewProjectName('');
      setShowCreateProjectModal(false);
      setDocsDropdownOpen(false);
      navigateWorkspace({ projectId: created.id, section: 'clients' });
      window.dispatchEvent(new Event('pramaan:projects-updated'));
      showToast('success', `Project "${created.name}" created`);
    } catch {
      showToast('error', 'Error creating project');
    } finally {
      setCreatingProject(false);
    }
  };

  const handleProjectUpdated = (updated: Project) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)));
    window.dispatchEvent(new Event('pramaan:projects-updated'));
  };

  const handleProjectDeleted = (projectId: string) => {
    const remaining = projects.filter((p) => p.id !== projectId);
    setProjects(remaining);
    setDocsDropdownOpen(false);
    navigateWorkspace({ projectId: remaining[0]?.id || null, section: 'clients' });
    window.dispatchEvent(new Event('pramaan:projects-updated'));
  };

  const handleClientCreated = (client: ProjectClient) => {
    if (client.projectId) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === client.projectId
            ? { ...p, clients: [client, ...(p.clients || [])] }
            : p,
        ),
      );
    }
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const filteredClients = (activeProject?.clients || []).filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q) ||
      getApplicationTypeLabel(c.applicationType).toLowerCase().includes(q)
    );
  });

  if (authLoading || loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-white dark:bg-black">
        <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-neutral-400">
          <div className="w-4 h-4 border-2 border-[#FA812F] border-t-transparent rounded-full animate-spin" />
          <span>Loading Developer Hub...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-white dark:bg-black text-slate-900 dark:text-white">
      {/* Main Workspace */}
      <div className="app-workspace py-6">
        {!activeProject && activeSection !== 'docs' ? (
          /* Empty State: Create First Project */
          <div className="max-w-xl mx-auto my-12 app-auth-card p-8 text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-orange-50 dark:bg-neutral-900 border border-orange-200 dark:border-neutral-800 flex items-center justify-center mx-auto">
              <FolderKanban className="w-6 h-6 text-[#FA812F]" />
            </div>
            <div>
              <h1 className="app-screen-title">
                Create your first Auth Project
              </h1>
              <p className="text-sm text-slate-500 dark:text-neutral-400 mt-2">
                Organize OAuth 2.0 client IDs, consent screen branding, logo, and domain verification under a project—just like Google Cloud Auth Platform.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateProjectModal(true)}
              className="btn-orange px-5 py-2.5 text-sm font-semibold rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Project</span>
            </button>
          </div>
        ) : (
          /* Google Cloud Auth Platform 2-Column Layout */
          <div className="flex flex-col md:flex-row gap-6">
            {/* Left Sidebar */}
            <aside className="app-workspace-nav w-full md:w-60 shrink-0 md:self-start">
              <nav className="flex flex-col gap-1">
                {activeProject && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSelectSection('clients')}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        activeSection === 'clients'
                          ? 'app-nav-active'
                          : 'text-slate-600 dark:text-neutral-400 hover:bg-slate-50 dark:hover:bg-neutral-900/60'
                      }`}
                    >
                      <KeyRound className="w-4 h-4" />
                      <span>Clients</span>
                      <span className="ml-auto text-xs font-mono opacity-75">
                        {activeProject.clients?.length || 0}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectSection('branding')}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        activeSection === 'branding'
                          ? 'app-nav-active'
                          : 'text-slate-600 dark:text-neutral-400 hover:bg-slate-50 dark:hover:bg-neutral-900/60'
                      }`}
                    >
                      <Palette className="w-4 h-4" />
                      <span>Branding</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectSection('settings')}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        activeSection === 'settings'
                          ? 'app-nav-active'
                          : 'text-slate-600 dark:text-neutral-400 hover:bg-slate-50 dark:hover:bg-neutral-900/60'
                      }`}
                    >
                      <Settings className="w-4 h-4" />
                      <span>Settings</span>
                    </button>
                  </>
                )}

                {/* Documentation with Side Dropdown */}
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeSection !== 'docs') {
                        setDocsDropdownOpen(true);
                        navigateWorkspace({ section: 'docs' });
                      } else {
                        setDocsDropdownOpen((v) => !v);
                      }
                    }}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      activeSection === 'docs'
                        ? 'app-nav-active'
                        : 'text-slate-600 dark:text-neutral-400 hover:bg-slate-50 dark:hover:bg-neutral-900/60'
                    }`}
                  >
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span>Documentation</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 ml-auto transition-transform duration-150 ${
                        docsDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {docsDropdownOpen && (
                    <div className="mt-1.5 ml-4 pl-3 border-l border-slate-200 dark:border-neutral-800 space-y-1">
                      <button
                        type="button"
                        onClick={() => handleSelectDoc('get-started')}
                        className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer text-left ${
                          activeSection === 'docs' && activeDocSlug === 'get-started'
                            ? 'bg-orange-50/80 dark:bg-neutral-900 text-[#FA812F] font-semibold'
                            : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-neutral-900/50'
                        }`}
                      >
                        {getDocIcon('get-started')}
                        <span>Get Started</span>
                      </button>

                      {DOCS_LIST.map((doc) => {
                        const isDocActive = activeSection === 'docs' && activeDocSlug === doc.slug;
                        return (
                          <button
                            key={doc.slug}
                            type="button"
                            onClick={() => handleSelectDoc(doc.slug)}
                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer text-left ${
                              isDocActive
                                ? 'bg-orange-50/80 dark:bg-neutral-900 text-[#FA812F] font-semibold'
                                : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-neutral-900/50'
                            }`}
                          >
                            {getDocIcon(doc.slug)}
                            <span className="truncate">{doc.shortTitle}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </nav>
            </aside>

            {/* Right Main Content */}
            <div className="flex-1 min-w-0">
              {activeProject && activeSection === 'clients' && (
                <div className="space-y-5">
                  <div className="app-workspace-heading flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <h1 className="app-screen-title">
                        Clients
                      </h1>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                        OAuth 2.0 client IDs authorized under <span className="font-semibold text-slate-700 dark:text-neutral-300">{activeProject.name}</span>.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCreateClientModal(true)}
                      className="btn-orange px-4 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 self-start cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Create client</span>
                    </button>
                  </div>

                  {/* Search Filter */}
                  <div className="relative max-w-sm">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter clients by name, ID, or type..."
                      className="w-full pl-9 pr-3.5 py-2 text-xs rounded-lg bg-white dark:bg-black border border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-neutral-600 focus:outline-none focus:ring-2 focus:ring-[#FF9644]/30 focus:border-[#FF9644]"
                    />
                  </div>

                  {/* Clients Table */}
                  {filteredClients.length === 0 ? (
                    <div className="p-10 rounded-xl border border-dashed border-slate-200 dark:border-neutral-800 text-center space-y-3">
                      <Layers className="w-8 h-8 text-slate-400 mx-auto" />
                      <div>
                        <p className="text-sm font-semibold text-slate-800 dark:text-neutral-200">
                          {searchQuery ? 'No matching OAuth clients' : 'No OAuth clients in this project'}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                          Create an OAuth 2.0 Client ID for your web, mobile, extension, or desktop app.
                        </p>
                      </div>
                      {!searchQuery && (
                        <button
                          type="button"
                          onClick={() => setShowCreateClientModal(true)}
                          className="btn-orange px-4 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Create client</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="app-panel overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                            <th className="py-3 px-4">Name</th>
                            <th className="py-3 px-4">Type</th>
                            <th className="py-3 px-4">Client ID</th>
                            <th className="py-3 px-4">Origins / Redirects</th>
                            <th className="py-3 px-4 text-right">Manage</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-neutral-800 text-xs">
                          {filteredClients.map((client) => (
                            <tr
                              key={client.id}
                              className="hover:bg-slate-50/70 dark:hover:bg-neutral-950 transition-colors"
                            >
                              <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                                <Link
                                  to={`/client/${client.id}`}
                                  className="hover:text-[#FA812F] transition-colors"
                                >
                                  {client.name}
                                </Link>
                              </td>
                              <td className="py-3.5 px-4 text-slate-600 dark:text-neutral-300">
                                {getApplicationTypeLabel(client.applicationType)}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-1.5">
                                  <code className="font-mono text-[11px] text-slate-600 dark:text-neutral-400">
                                    {client.id.slice(0, 18)}…
                                  </code>
                                  <button
                                    type="button"
                                    onClick={() => handleCopy(client.id, client.id)}
                                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-400 hover:text-[#FA812F] cursor-pointer"
                                    title="Copy Client ID"
                                  >
                                    {copiedId === client.id ? (
                                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-slate-500 dark:text-neutral-400">
                                <span>{client.javascriptOrigins?.length || 0} origins</span>
                                <span className="mx-1.5">·</span>
                                <span>{client.redirectURIs?.length || 0} redirects</span>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <Link
                                  to={`/client/${client.id}`}
                                  className="inline-flex items-center gap-1 font-semibold text-[#FA812F] hover:underline"
                                >
                                  <span>Open</span>
                                  <ExternalLink className="w-3 h-3" />
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeProject && activeSection === 'branding' && (
                <ProjectBrandingSection
                  project={activeProject}
                  onProjectUpdated={handleProjectUpdated}
                />
              )}

              {activeProject && activeSection === 'settings' && (
                <ProjectSettingsSection
                  project={activeProject}
                  onProjectUpdated={handleProjectUpdated}
                  onProjectDeleted={handleProjectDeleted}
                />
              )}

              {activeSection === 'docs' && (
                <DeveloperDocsSection
                  activeDocSlug={activeDocSlug}
                  onSelectDoc={handleSelectDoc}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Create Project Modal */}
      {showCreateProjectModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCreateProjectModal(false);
          }}
        >
          <div className="w-full max-w-md app-dialog overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-neutral-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FolderKanban className="w-4 h-4 text-[#FA812F]" />
                New Project
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateProjectModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
                  Project name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="My SaaS App"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-black border border-slate-300 dark:border-neutral-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9644]/30 focus:border-[#FF9644]"
                />
                <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1.5">
                  Projects group your OAuth 2.0 clients, consent screen branding, logo, and domain verification.
                </p>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateProjectModal(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newProjectName.trim() || creatingProject}
                  className="btn-orange px-5 py-2 text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {creatingProject ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create OAuth Client ID Modal (Progressive Disclosure) */}
      <CreateOAuthClientModal
        isOpen={showCreateClientModal}
        projectId={activeProject?.id}
        projectName={activeProject?.name}
        onClose={() => setShowCreateClientModal(false)}
        onCreated={handleClientCreated}
      />
    </div>
  );
}
