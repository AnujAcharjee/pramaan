import { useState, useEffect, useRef } from 'react';
import {
  Upload,
  Trash2,
  ShieldCheck,
  ShieldAlert,
  Globe,
  Copy,
  Check,
  RefreshCw,
  Save,
  Image as ImageIcon,
  Mail,
} from 'lucide-react';
import type { Project } from '../../types/developer';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { SelectDropdown, type SelectOption } from '../ui/SelectDropdown';

interface ProjectBrandingSectionProps {
  project: Project;
  onProjectUpdated: (project: Project) => void;
}

export function ProjectBrandingSection({ project, onProjectUpdated }: ProjectBrandingSectionProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const verifiedEmails: SelectOption<string>[] = user?.email
    ? [
        {
          value: user.email,
          label: user.email,
          badge: 'Verified',
          description: 'Primary account email',
          icon: <Mail className="w-4 h-4 text-[#FA812F]" />,
        },
      ]
    : [];

  const [appName, setAppName] = useState(project.appName || project.name);
  const [supportEmail, setSupportEmail] = useState(project.supportEmail || user?.email || '');
  const [developerEmail, setDeveloperEmail] = useState(project.developerEmail || user?.email || '');
  const [domain, setDomain] = useState(project.domain || 'localhost');
  const [homePageUrl, setHomePageUrl] = useState(project.homePageUrl || '');
  const [privacyPolicyUrl, setPrivacyPolicyUrl] = useState(project.privacyPolicyUrl || '');
  const [termsUrl, setTermsUrl] = useState(project.termsUrl || '');

  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [verifyingDomain, setVerifyingDomain] = useState(false);
  const [copiedTxt, setCopiedTxt] = useState(false);

  useEffect(() => {
    setAppName(project.appName || project.name);
    setSupportEmail(project.supportEmail || user?.email || '');
    setDeveloperEmail(project.developerEmail || user?.email || '');
    setDomain(project.domain || 'localhost');
    setHomePageUrl(project.homePageUrl || '');
    setPrivacyPolicyUrl(project.privacyPolicyUrl || '');
    setTermsUrl(project.termsUrl || '');
  }, [project, user?.email]);

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/developer/projects/${encodeURIComponent(project.id)}/branding`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          appName: appName.trim(),
          supportEmail: supportEmail.trim() || null,
          developerEmail: developerEmail.trim() || null,
          domain: domain.trim() || 'localhost',
          homePageUrl: homePageUrl.trim() || null,
          privacyPolicyUrl: privacyPolicyUrl.trim() || null,
          termsUrl: termsUrl.trim() || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('error', data.message || data.error?.message || 'Failed to save branding');
        return;
      }
      onProjectUpdated({ ...project, ...data.project });
      showToast('success', 'Branding saved');
    } catch {
      showToast('error', 'Error connecting to developer service');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('logo', file);

    setUploadingLogo(true);
    try {
      const res = await fetch(`/api/v1/developer/projects/${encodeURIComponent(project.id)}/logo`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('error', data.message || data.error?.message || 'Failed to upload logo');
        return;
      }
      onProjectUpdated({ ...project, logo: data.logo });
      showToast('success', 'App logo uploaded');
    } catch {
      showToast('error', 'Error uploading logo');
    } finally {
      setUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveLogo = async () => {
    setUploadingLogo(true);
    try {
      const res = await fetch(`/api/v1/developer/projects/${encodeURIComponent(project.id)}/logo`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('error', data.message || 'Failed to remove logo');
        return;
      }
      onProjectUpdated({ ...project, logo: null });
      showToast('success', 'App logo removed');
    } catch {
      showToast('error', 'Error removing logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleVerifyDomain = async () => {
    setVerifyingDomain(true);
    try {
      const res = await fetch(
        `/api/v1/developer/projects/${encodeURIComponent(project.id)}/verify-domain`,
        {
          method: 'POST',
          credentials: 'include',
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('error', data.message || data.error?.message || 'Domain verification failed');
        return;
      }
      onProjectUpdated({ ...project, ...data.project });
      showToast('success', 'Domain verified successfully');
    } catch {
      showToast('error', 'Error verifying domain');
    } finally {
      setVerifyingDomain(false);
    }
  };

  const txtValue = `pramaan-verification=${project.domainVerificationToken || ''}`;
  const txtHost = `_pramaan-verification.${project.domain}`;

  return (
    <form onSubmit={handleSaveBranding} className="space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200 dark:border-neutral-800">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Branding</h2>
        <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
          Configure how your application appears on the OAuth consent screen and verify your authorized domain.
        </p>
      </div>

      {/* App Information */}
      <div className="app-panel p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">App information</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
              App name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              placeholder="My Application"
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-black border border-slate-300 dark:border-neutral-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9644]/30 focus:border-[#FF9644]"
            />
            <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1">
              The name of the app asking for consent.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
              User support email <span className="text-rose-500">*</span>
            </label>
            <SelectDropdown
              value={supportEmail}
              onChange={(val) => setSupportEmail(val)}
              options={verifiedEmails}
              placeholder="Select a verified email..."
            />
            <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1">
              Only verified emails on your account can be used as the user support email.
            </p>
          </div>
        </div>
      </div>

      {/* App Logo */}
      <div className="app-panel p-6 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">App logo</h3>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
            Upload a square image (PNG, JPG, WebP up to 5MB) shown on the OAuth consent screen.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <div className="w-20 h-20 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900 flex items-center justify-center overflow-hidden shrink-0">
            {project.logo ? (
              <img src={project.logo} alt={appName} className="w-full h-full object-cover" />
            ) : (
              <ImageIcon className="w-7 h-7 text-slate-400 dark:text-neutral-600" />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingLogo}
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-black text-slate-800 dark:text-neutral-200 hover:border-[#FF9644] hover:text-[#FA812F] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingLogo ? 'Uploading...' : project.logo ? 'Change Logo' : 'Upload Logo'}</span>
            </button>

            {project.logo && (
              <button
                type="button"
                disabled={uploadingLogo}
                onClick={handleRemoveLogo}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Authorized Domain & Verification */}
      <div className="app-panel p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#FA812F]" />
              Authorized domain & verification
            </h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
              Verify ownership of your primary domain via DNS TXT record.
            </p>
          </div>
          {project.domainStatus === 'VERIFIED' ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800">
              <ShieldAlert className="w-3.5 h-3.5" />
              Pending verification
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
              Authorized domain
            </label>
            <input
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="example.com"
              className="w-full px-3.5 py-2 text-sm font-mono rounded-lg bg-white dark:bg-black border border-slate-300 dark:border-neutral-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9644]/30 focus:border-[#FF9644]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
              Application home page
            </label>
            <input
              type="url"
              value={homePageUrl}
              onChange={(e) => setHomePageUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-black border border-slate-300 dark:border-neutral-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9644]/30 focus:border-[#FF9644]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
              Privacy policy link
            </label>
            <input
              type="url"
              value={privacyPolicyUrl}
              onChange={(e) => setPrivacyPolicyUrl(e.target.value)}
              placeholder="https://example.com/privacy"
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-black border border-slate-300 dark:border-neutral-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9644]/30 focus:border-[#FF9644]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
              Terms of service link
            </label>
            <input
              type="url"
              value={termsUrl}
              onChange={(e) => setTermsUrl(e.target.value)}
              placeholder="https://example.com/terms"
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-black border border-slate-300 dark:border-neutral-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9644]/30 focus:border-[#FF9644]"
            />
          </div>
        </div>

        {/* DNS TXT Verification Box */}
        {project.domain && project.domain !== 'localhost' && project.domainStatus !== 'VERIFIED' && (
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-3">
            <p className="text-xs font-semibold text-slate-800 dark:text-neutral-200">
              DNS TXT Record Verification
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 dark:text-neutral-400 block mb-1">Host / Name</span>
                <code className="block px-2.5 py-1.5 rounded bg-white dark:bg-black border border-slate-200 dark:border-neutral-800 font-mono text-slate-800 dark:text-neutral-200 break-all">
                  {txtHost}
                </code>
              </div>
              <div>
                <span className="text-slate-500 dark:text-neutral-400 block mb-1">TXT Value</span>
                <div className="flex items-center gap-1.5">
                  <code className="flex-1 px-2.5 py-1.5 rounded bg-white dark:bg-black border border-slate-200 dark:border-neutral-800 font-mono text-slate-800 dark:text-neutral-200 truncate">
                    {txtValue}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(txtValue);
                      setCopiedTxt(true);
                      setTimeout(() => setCopiedTxt(false), 1800);
                    }}
                    className="p-1.5 rounded border border-slate-200 dark:border-neutral-800 bg-white dark:bg-black hover:border-[#FF9644] cursor-pointer"
                    title="Copy TXT value"
                  >
                    {copiedTxt ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={verifyingDomain}
                onClick={handleVerifyDomain}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-black text-slate-800 dark:text-neutral-200 hover:border-[#FF9644] hover:text-[#FA812F] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${verifyingDomain ? 'animate-spin' : ''}`} />
                <span>{verifyingDomain ? 'Verifying...' : 'Verify Domain'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Developer Contact */}
      <div className="app-panel p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Developer contact information</h3>
        <div className="max-w-md">
          <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
            Email address
          </label>
          <input
            type="email"
            value={developerEmail}
            onChange={(e) => setDeveloperEmail(e.target.value)}
            placeholder="developer@example.com"
            className="w-full px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-black border border-slate-300 dark:border-neutral-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9644]/30 focus:border-[#FF9644]"
          />
          <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1">
            Used by Pramaan to notify you about changes to your project.
          </p>
        </div>
      </div>

      {/* Form End Save Bar */}
      <div className="flex items-center justify-end pt-2">
        <button
          type="submit"
          disabled={saving}
          className="btn-orange px-5 py-2.5 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Save Branding'}</span>
        </button>
      </div>
    </form>
  );
}
