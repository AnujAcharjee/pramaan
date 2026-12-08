import { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Copy,
  Check,
  Download,
  KeyRound,
  Globe,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import {
  APPLICATION_TYPE_OPTIONS,
  getApplicationTypeLabel,
  type OAuthApplicationType,
  type ProjectClient,
} from '../../types/developer';
import { useToast } from '../../context/ToastContext';
import { SelectDropdown, type SelectOption } from '../ui/SelectDropdown';

interface CreateOAuthClientModalProps {
  isOpen: boolean;
  projectId?: string;
  projectName?: string;
  onClose: () => void;
  onCreated: (client: ProjectClient) => void;
}

interface CreatedCredentials {
  client: ProjectClient;
  clientSecret: string | null;
}

export function CreateOAuthClientModal({
  isOpen,
  projectId,
  projectName,
  onClose,
  onCreated,
}: CreateOAuthClientModalProps) {
  const { showToast } = useToast();

  // Step 1: Application type
  const [applicationType, setApplicationType] = useState<OAuthApplicationType | ''>('');
  // Step 2: Name (appears dynamically after Application type is selected)
  const [name, setName] = useState('');
  // Step 3: Origins & Redirect URIs (appear dynamically after Name is entered)
  const [jsOrigins, setJsOrigins] = useState<string[]>([]);
  const [redirectUris, setRedirectUris] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<CreatedCredentials | null>(null);
  const [copiedField, setCopiedField] = useState<'id' | 'secret' | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setApplicationType('');
      setName('');
      setJsOrigins([]);
      setRedirectUris([]);
      setSubmitting(false);
      setCreatedCredentials(null);
      setCopiedField(null);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const selectedOption = APPLICATION_TYPE_OPTIONS.find((opt) => opt.value === applicationType);

  const appTypeOptions: SelectOption<OAuthApplicationType>[] = APPLICATION_TYPE_OPTIONS.map((opt) => ({
    value: opt.value,
    label: opt.label,
    description: opt.description,
  }));

  const handleApplicationTypeChange = (nextType: OAuthApplicationType | '') => {
    setApplicationType(nextType);
    if (nextType) {
      const opt = APPLICATION_TYPE_OPTIONS.find((o) => o.value === nextType);
      if (opt && !name.trim()) {
        setName(opt.defaultName);
      }
      if (opt?.supportsJsOrigins && jsOrigins.length === 0) {
        setJsOrigins(['']);
      } else if (!opt?.supportsJsOrigins) {
        setJsOrigins([]);
      }
      if (opt?.supportsRedirectUris && redirectUris.length === 0) {
        setRedirectUris(['']);
      }
    } else {
      setName('');
      setJsOrigins([]);
      setRedirectUris([]);
    }
  };

  const handleCopy = (text: string, field: 'id' | 'secret') => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleDownloadJson = () => {
    if (!createdCredentials) return;
    const payload = {
      installed_or_web: {
        client_id: createdCredentials.client.id,
        project_id: createdCredentials.client.projectId || projectId || null,
        application_type: createdCredentials.client.applicationType,
        auth_uri: `${window.location.origin}/oauth/authorize`,
        token_uri: `${window.location.origin}/oauth/token`,
        ...(createdCredentials.clientSecret ? { client_secret: createdCredentials.clientSecret } : {}),
        javascript_origins: createdCredentials.client.javascriptOrigins || [],
        redirect_uris: createdCredentials.client.redirectURIs || [],
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `client_secret_${createdCredentials.client.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicationType || !name.trim()) return;

    const cleanOrigins = jsOrigins.map((u) => u.trim()).filter(Boolean);
    const cleanRedirects = redirectUris.map((u) => u.trim()).filter(Boolean);

    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/developer/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          project_id: projectId,
          application_type: applicationType,
          name: name.trim(),
          client_type: selectedOption?.defaultClientType || 'CONFIDENTIAL',
          javascript_origins: cleanOrigins,
          redirect_uris: cleanRedirects,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('error', data.message || data.error?.message || 'Failed to create OAuth client');
        return;
      }

      onCreated(data.client);
      setCreatedCredentials({
        client: data.client,
        clientSecret: data.clientSecret || null,
      });
      showToast('success', 'OAuth client created');
    } catch {
      showToast('error', 'Error connecting to developer service');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col app-dialog overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-6 py-4 bg-white dark:bg-black border-b border-slate-200 dark:border-neutral-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#FA812F]" />
              {createdCredentials ? 'OAuth client created' : 'Create OAuth client ID'}
            </h2>
            {projectName && (
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                Project: <span className="font-medium text-slate-700 dark:text-neutral-300">{projectName}</span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Credentials Created View (Google Cloud style) */}
        {createdCredentials ? (
          <div className="p-6 space-y-5">
            <div className="flex items-start gap-3 p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
                <p className="font-semibold">
                  {createdCredentials.client.name} ({getApplicationTypeLabel(createdCredentials.client.applicationType)})
                </p>
                <p className="mt-0.5">
                  Copy or download your credentials now. For security, your Client Secret will not be displayed again after closing this dialog.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400 mb-1.5">
                  Your Client ID
                </label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-3 py-2.5 rounded-lg bg-slate-100 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-xs font-mono text-slate-900 dark:text-white break-all">
                    {createdCredentials.client.id}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy(createdCredentials.client.id, 'id')}
                    className="px-3 py-2.5 rounded-lg border border-slate-200 dark:border-neutral-800 hover:border-[#FF9644] text-xs font-medium text-slate-700 dark:text-neutral-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedField === 'id' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedField === 'id' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              {createdCredentials.clientSecret ? (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400 mb-1.5">
                    Your Client Secret
                  </label>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 px-3 py-2.5 rounded-lg bg-slate-100 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-xs font-mono text-slate-900 dark:text-white break-all">
                      {createdCredentials.clientSecret}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopy(createdCredentials.clientSecret!, 'secret')}
                      className="px-3 py-2.5 rounded-lg border border-slate-200 dark:border-neutral-800 hover:border-[#FF9644] text-xs font-medium text-slate-700 dark:text-neutral-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedField === 'secret' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedField === 'secret' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-xs text-sky-800 dark:text-sky-300">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Public client (PKCE enforced) — no Client Secret is issued for this application type.</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={handleDownloadJson}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-black text-slate-800 dark:text-neutral-200 hover:border-[#FF9644] hover:text-[#FA812F] flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download JSON</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="btn-orange px-5 py-2 text-xs font-semibold rounded-lg cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        ) : (
          /* Progressive Disclosure Form (Google Cloud OAuth Client Creation UX) */
          <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto">
            {/* Step 1: Application type */}
            <div>
              <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-1.5">
                Application type <span className="text-rose-500">*</span>
              </label>
              <SelectDropdown
                value={applicationType}
                onChange={(val) => handleApplicationTypeChange(val)}
                options={appTypeOptions}
                placeholder="Select an application type..."
              />
              {selectedOption && (
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1.5">
                  {selectedOption.description} ({selectedOption.defaultClientType === 'CONFIDENTIAL' ? 'Confidential client' : 'Public PKCE client'})
                </p>
              )}
            </div>

            {/* Step 2: Name (appears dynamically after Application type is chosen) */}
            {applicationType && (
              <div className="pt-2 border-t border-slate-100 dark:border-neutral-900 animate-fadeIn">
                <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-1.5">
                  Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={selectedOption?.defaultName || 'Web client 1'}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-black border border-slate-300 dark:border-neutral-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-neutral-600 focus:outline-none focus:ring-2 focus:ring-[#FF9644]/30 focus:border-[#FF9644] transition-all"
                />
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1.5">
                  The name of your OAuth 2.0 client. This name is only used to identify the client in the console and will not be shown to end users.
                </p>
              </div>
            )}

            {/* Step 3: Origins & Redirect URIs (appear dynamically once Name is entered) */}
            {applicationType && name.trim().length > 0 && (
              <div className="space-y-6 pt-2 border-t border-slate-100 dark:border-neutral-900">
                {/* 4. Authorized JavaScript origins (Web application) */}
                {selectedOption?.supportsJsOrigins && (
                  <div>
                    <div className="mb-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Globe className="w-4 h-4 text-[#FA812F]" />
                        Authorized JavaScript origins
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                        For use with requests from a browser. Enter origin URLs (http or https) without trailing slashes or paths.
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      {jsOrigins.map((origin, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <div className="flex-1">
                            <label className="block text-[11px] font-medium text-slate-500 dark:text-neutral-400 mb-1">
                              URIs {idx + 1}
                            </label>
                            <input
                              type="url"
                              value={origin}
                              onChange={(e) => {
                                const next = [...jsOrigins];
                                next[idx] = e.target.value;
                                setJsOrigins(next);
                              }}
                              placeholder={idx === 0 ? 'http://localhost:3000' : 'https://app.example.com'}
                              className="w-full px-3.5 py-2 text-xs font-mono rounded-lg bg-white dark:bg-black border border-slate-300 dark:border-neutral-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-neutral-600 focus:outline-none focus:ring-2 focus:ring-[#FF9644]/30 focus:border-[#FF9644]"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setJsOrigins(jsOrigins.filter((_, i) => i !== idx))}
                            className="mt-5 p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
                            title="Remove origin"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => setJsOrigins([...jsOrigins, ''])}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#FA812F] hover:bg-orange-50 dark:hover:bg-neutral-900 rounded-lg border border-slate-200 dark:border-neutral-800 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>ADD URI</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* 5. Authorized redirect URIs */}
                {selectedOption?.supportsRedirectUris && (
                  <div>
                    <div className="mb-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-[#FA812F]" />
                        Authorized redirect URIs
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                        For use with requests from a web server. Users will be redirected to one of these HTTP or HTTPS paths after authentication.
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      {redirectUris.map((uri, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <div className="flex-1">
                            <label className="block text-[11px] font-medium text-slate-500 dark:text-neutral-400 mb-1">
                              URIs {idx + 1}
                            </label>
                            <input
                              type="url"
                              value={uri}
                              onChange={(e) => {
                                const next = [...redirectUris];
                                next[idx] = e.target.value;
                                setRedirectUris(next);
                              }}
                              placeholder={
                                idx === 0
                                  ? 'http://localhost:3000/api/auth/callback'
                                  : 'https://app.example.com/api/auth/callback'
                              }
                              className="w-full px-3.5 py-2 text-xs font-mono rounded-lg bg-white dark:bg-black border border-slate-300 dark:border-neutral-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-neutral-600 focus:outline-none focus:ring-2 focus:ring-[#FF9644]/30 focus:border-[#FF9644]"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setRedirectUris(redirectUris.filter((_, i) => i !== idx))}
                            className="mt-5 p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
                            title="Remove redirect URI"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => setRedirectUris([...redirectUris, ''])}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#FA812F] hover:bg-orange-50 dark:hover:bg-neutral-900 rounded-lg border border-slate-200 dark:border-neutral-800 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>ADD URI</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-black text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-900 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!applicationType || !name.trim() || submitting}
                className="btn-orange px-5 py-2 text-xs font-semibold rounded-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
