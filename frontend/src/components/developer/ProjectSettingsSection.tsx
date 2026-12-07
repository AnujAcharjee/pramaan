import { useState, useEffect } from 'react';
import { Copy, Check, Save, Trash2, AlertTriangle } from 'lucide-react';
import type { Project } from '../../types/developer';
import { useToast } from '../../context/ToastContext';
import { SelectDropdown, type SelectOption } from '../ui/SelectDropdown';

const ENVIRONMENT_OPTIONS: SelectOption<'development' | 'production'>[] = [
  {
    value: 'development',
    label: 'Development',
    description: 'For local testing and staging environments',
  },
  {
    value: 'production',
    label: 'Production',
    description: 'For live user-facing applications',
  },
];

interface ProjectSettingsSectionProps {
  project: Project;
  onProjectUpdated: (project: Project) => void;
  onProjectDeleted: (projectId: string) => void;
}

export function ProjectSettingsSection({
  project,
  onProjectUpdated,
  onProjectDeleted,
}: ProjectSettingsSectionProps) {
  const { showToast } = useToast();

  const [name, setName] = useState(project.name);
  const [environment, setEnvironment] = useState<'development' | 'production'>(project.environment);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    setName(project.name);
    setEnvironment(project.environment);
    setConfirmDelete(false);
  }, [project]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/v1/developer/projects/${encodeURIComponent(project.id)}/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: name.trim(),
          environment,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('error', data.message || data.error?.message || 'Failed to update settings');
        return;
      }
      onProjectUpdated({ ...project, ...data.project });
      showToast('success', 'Project settings saved');
    } catch {
      showToast('error', 'Error updating project settings');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/v1/developer/projects/${encodeURIComponent(project.id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast('error', data.message || 'Failed to delete project');
        return;
      }
      showToast('success', 'Project deleted');
      onProjectDeleted(project.id);
    } catch {
      showToast('error', 'Error deleting project');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200 dark:border-neutral-800">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Settings</h2>
        <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
          Manage project identity, runtime environment, and lifecycle.
        </p>
      </div>

      {/* General Settings */}
      <form
        onSubmit={handleSave}
        className="app-panel p-6 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
              Project name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-black border border-slate-300 dark:border-neutral-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9644]/30 focus:border-[#FF9644]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
              Project ID
            </label>
            <div className="flex items-center gap-2">
              <code className="flex-1 px-3.5 py-2 text-xs font-mono rounded-lg bg-slate-100 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-300 truncate">
                {project.id}
              </code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(project.id);
                  setCopiedId(true);
                  setTimeout(() => setCopiedId(false), 1800);
                }}
                className="p-2 rounded-lg border border-slate-200 dark:border-neutral-800 hover:border-[#FF9644] cursor-pointer"
                title="Copy Project ID"
              >
                {copiedId ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-xs">
          <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
            Default environment
          </label>
          <SelectDropdown
            value={environment}
            onChange={(val) => setEnvironment(val)}
            options={ENVIRONMENT_OPTIONS}
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="btn-orange px-4 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </form>

      {/* Danger Zone */}
      <div className="bg-white dark:bg-black border border-rose-200 dark:border-rose-900/60 rounded-xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-rose-600 dark:text-rose-400">Delete project</h3>
            <p className="text-xs text-slate-600 dark:text-neutral-400 mt-1">
              Deleting this project permanently removes all OAuth 2.0 client IDs, secrets, and branding associated with it. This action cannot be undone.
            </p>
          </div>
        </div>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Project</span>
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{deleting ? 'Deleting...' : `Confirm delete "${project.name}"`}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-300 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
