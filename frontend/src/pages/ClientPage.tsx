import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Key,
  Plus,
  Trash2,
  Copy,
  Check,
  RefreshCw,
  Lock,
  ArrowRight,
  AlertCircle,
  Edit3,
  X,
  Sliders,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApplicationTypeLabel, type OAuthApplicationType } from '../types/developer';

interface ClientDetail {
  id: string;
  projectId?: string | null;
  name: string;
  domain: string;
  avatar?: string | null;
  applicationType?: OAuthApplicationType;
  domainStatus: 'PENDING' | 'VERIFIED';
  domainVerificationToken?: string | null;
  domainVerificationMethod?: string;
  domainVerifiedAt?: string | null;
  clientType: 'CONFIDENTIAL' | 'PUBLIC';
  environment: 'development' | 'production' | 'DEVELOPMENT' | 'PRODUCTION';
  enforcePKCE: boolean;
  javascriptOrigins?: string[];
  redirectURIs: string[];
  isActive: boolean;
  createdAt?: string;
}

export function ClientPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [client, setClient] = useState<ClientDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [clientSecret, setClientSecret] = useState('pramaan_sec_****************************');
  const [secretRevealed, setSecretRevealed] = useState(false);
  const [newOrigin, setNewOrigin] = useState('');
  const [newUri, setNewUri] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Action loaders
  const [rotating, setRotating] = useState(false);
  const [togglingPkce, setTogglingPkce] = useState(false);
  const [togglingStatus, setTogglingStatus] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Edit client name and domain modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDomain, setEditDomain] = useState('');
  const [updatingDetails, setUpdatingDetails] = useState(false);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const fetchClient = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`/api/v1/developer/clients/${encodeURIComponent(id)}`, {
        credentials: 'include',
      });

      if (res.ok) {
        const data = await res.json();
        setClient(data.client);
      } else {
        const err = await res.json().catch(() => ({}));
        setError(err.message || 'Unable to load client application details.');
      }
    } catch {
      setError('Network connection error while fetching client details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (isAuthenticated && id) {
      fetchClient();
    }
  }, [isAuthenticated, id, fetchClient]);

  useEffect(() => {
    if (client) {
      window.dispatchEvent(
        new CustomEvent('pramaan:active-client', {
          detail: { id: client.id, name: client.name, projectId: client.projectId },
        }),
      );
    }
    return () => {
      window.dispatchEvent(new CustomEvent('pramaan:active-client', { detail: null }));
    };
  }, [client]);

  // ----------------- TOGGLE PKCE -----------------
  const handleTogglePkce = async () => {
    if (!id || !client) return;
    const nextVal = !client.enforcePKCE;

    setTogglingPkce(true);
    try {
      const res = await fetch(`/api/v1/developer/clients/${encodeURIComponent(id)}/pkce`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ enforcePKCE: nextVal }),
      });

      if (res.ok) {
        const data = await res.json();
        setClient(data.client);
        showToast('success', `PKCE enforcement ${nextVal ? 'enabled' : 'disabled'}.`);
      } else {
        const err = await res.json().catch(() => ({}));
        showToast('error', err.message || 'Failed to update PKCE setting.');
      }
    } catch {
      showToast('error', 'Error connecting to developer service.');
    } finally {
      setTogglingPkce(false);
    }
  };

  // ----------------- TOGGLE ACTIVE STATUS -----------------
  const handleToggleStatus = async () => {
    if (!id || !client) return;
    const nextVal = !client.isActive;

    setTogglingStatus(true);
    try {
      const res = await fetch(`/api/v1/developer/clients/${encodeURIComponent(id)}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ isActive: nextVal }),
      });

      if (res.ok) {
        const data = await res.json();
        setClient(data.client);
        showToast('success', `Application ${nextVal ? 'activated' : 'suspended'}.`);
      } else {
        const err = await res.json().catch(() => ({}));
        showToast('error', err.message || 'Failed to update application status.');
      }
    } catch {
      showToast('error', 'Error connecting to developer service.');
    } finally {
      setTogglingStatus(false);
    }
  };

  // ----------------- REDIRECT URIs -----------------
  const handleAddUri = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUri || !id) return;
    if (client?.redirectURIs?.includes(newUri.trim())) {
      showToast('info', 'This redirect URI is already registered.');
      return;
    }

    try {
      const res = await fetch(`/api/v1/developer/clients/${encodeURIComponent(id)}/redirect-uris`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ uri: newUri.trim() }),
      });

      if (res.ok) {
        setClient((prev) =>
          prev
            ? { ...prev, redirectURIs: [...(prev.redirectURIs || []), newUri.trim()] }
            : null
        );
        setNewUri('');
        showToast('success', 'Redirect URI added successfully.');
      } else {
        const err = await res.json().catch(() => ({}));
        showToast('error', err.message || 'Failed to add redirect URI.');
      }
    } catch {
      showToast('error', 'Error connecting to backend.');
    }
  };

  // ----------------- JAVASCRIPT ORIGINS -----------------
  const handleAddOrigin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrigin || !id) return;
    const trimmed = newOrigin.trim();
    if (client?.javascriptOrigins?.includes(trimmed)) {
      showToast('info', 'This JavaScript origin is already registered.');
      return;
    }

    try {
      const res = await fetch(
        `/api/v1/developer/clients/${encodeURIComponent(id)}/javascript-origins`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ origin: trimmed }),
        },
      );

      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        const savedOrigin = data.origin || trimmed;
        setClient((prev) =>
          prev
            ? { ...prev, javascriptOrigins: [...(prev.javascriptOrigins || []), savedOrigin] }
            : null,
        );
        setNewOrigin('');
        showToast('success', 'Authorized JavaScript origin added.');
      } else {
        const err = await res.json().catch(() => ({}));
        showToast('error', err.message || 'Failed to add JavaScript origin.');
      }
    } catch {
      showToast('error', 'Error connecting to backend.');
    }
  };

  const handleRemoveOrigin = async (origin: string) => {
    if (!id) return;

    try {
      const res = await fetch(
        `/api/v1/developer/clients/${encodeURIComponent(id)}/javascript-origins`,
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ origin }),
        },
      );

      if (res.ok) {
        setClient((prev) =>
          prev
            ? {
                ...prev,
                javascriptOrigins: (prev.javascriptOrigins || []).filter((o) => o !== origin),
              }
            : null,
        );
        showToast('info', 'JavaScript origin removed.');
      } else {
        const err = await res.json().catch(() => ({}));
        showToast('error', err.message || 'Failed to remove JavaScript origin.');
      }
    } catch {
      showToast('error', 'Error connecting to backend.');
    }
  };

  const handleRemoveUri = async (uri: string) => {
    if (!id) return;

    try {
      const res = await fetch(`/api/v1/developer/clients/${encodeURIComponent(id)}/redirect-uris`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ uri }),
      });

      if (res.ok) {
        setClient((prev) =>
          prev
            ? { ...prev, redirectURIs: prev.redirectURIs.filter((u) => u !== uri) }
            : null
        );
        showToast('info', 'Redirect URI removed.');
      } else {
        const err = await res.json().catch(() => ({}));
        showToast('error', err.message || 'Failed to remove redirect URI.');
      }
    } catch {
      showToast('error', 'Error connecting to backend.');
    }
  };

  // ----------------- ROTATE SECRET -----------------
  const handleRotateSecret = async () => {
    if (!id) return;
    if (
      !confirm(
        'Are you sure you want to rotate the Client Secret? Existing integrations using the old secret will stop authenticating immediately.'
      )
    ) {
      return;
    }

    setRotating(true);
    try {
      const res = await fetch(`/api/v1/developer/clients/${encodeURIComponent(id)}/rotate-secret`, {
        method: 'POST',
        credentials: 'include',
      });

      if (res.ok) {
        const data = await res.json();
        const rotatedSecret = data.clientSecret || data.secret;
        setClientSecret(rotatedSecret);
        setSecretRevealed(true);
        showToast('success', 'New client secret generated! Please store it securely.');
      } else {
        const err = await res.json().catch(() => ({}));
        showToast('error', err.message || 'Failed to rotate client secret.');
      }
    } catch {
      showToast('error', 'Error connecting to backend.');
    } finally {
      setRotating(false);
    }
  };

  // ----------------- DELETE APPLICATION -----------------
  const handleDeleteClient = async () => {
    if (!id || !client) return;
    if (
      !confirm(
        `Are you sure you want to permanently delete "${client.name}"? All issued tokens and credentials will be invalidated immediately.`
      )
    ) {
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch(`/api/v1/developer/clients/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (res.ok) {
        showToast('success', 'Application deleted permanently.');
        navigate('/developer');
      } else {
        const err = await res.json().catch(() => ({}));
        showToast('error', err.message || 'Failed to delete application.');
      }
    } catch {
      showToast('error', 'Error connecting to developer service.');
    } finally {
      setDeleting(false);
    }
  };

  // ----------------- EDIT DETAILS MODAL -----------------
  const openEditModal = () => {
    setEditName(client?.name || '');
    setEditDomain(client?.domain || '');
    setShowEditModal(true);
  };

  const handleUpdateDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !editName.trim()) return;

    setUpdatingDetails(true);
    try {
      const res = await fetch(`/api/v1/developer/clients/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: editName.trim(),
          domain: editDomain.trim() || 'localhost',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.client) {
          setClient(data.client);
        }
        setShowEditModal(false);
        showToast('success', 'Application details updated successfully!');
      } else {
        const err = await res.json().catch(() => ({}));
        showToast('error', err.message || 'Failed to update application details.');
      }
    } catch {
      showToast('error', 'Network error connecting to backend.');
    } finally {
      setUpdatingDetails(false);
    }
  };

  // ----------------- AUTHENTICATION GATE -----------------
  if (authLoading) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center">
        <RefreshCw className="w-8 h-8 text-[#FA812F] animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-16 bg-white dark:bg-black transition-colors">
        <div className="w-full max-w-md app-auth-card p-8 sm:p-10 text-center">
          <div className="w-14 h-14 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-[#FA812F] flex items-center justify-center mx-auto mb-5">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mb-2">
            Sign In Required
          </h2>
          <p className="text-sm text-slate-500 dark:text-neutral-400 mb-6 leading-relaxed">
            Developer client configuration is restricted to authenticated developers. Please sign in to view this application.
          </p>
          <div className="space-y-3">
            <Link
              to={`/signin?redirect=${encodeURIComponent(`/client/${id}`)}`}
              className="btn-orange w-full py-2.5 text-sm font-semibold flex items-center justify-center gap-2"
            >
              <span>Sign In to Continue</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading && !client) {
    return (
      <div className="app-workspace py-10 transition-colors">
        <div className="h-10 w-72 bg-slate-200 dark:bg-neutral-800 rounded mb-8 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 h-64 bg-slate-200 dark:bg-neutral-800 rounded-2xl animate-pulse" />
          <div className="lg:col-span-6 h-64 bg-slate-200 dark:bg-neutral-800 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error && !client) {
    return (
      <div className="app-workspace py-16 text-center">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Application Not Found</h2>
        <p className="text-sm text-slate-500 dark:text-neutral-400 mb-6">{error}</p>
        <Link to="/developer" className="btn-orange px-5 py-2 text-sm font-semibold inline-flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Developer Hub</span>
        </Link>
      </div>
    );
  }

  const clientId = client?.id || id || '';
  const clientName = client?.name || 'OAuth Application';
  const javascriptOrigins = client?.javascriptOrigins || [];
  const redirectUris = client?.redirectURIs || [];
  const applicationTypeLabel = getApplicationTypeLabel(client?.applicationType);
  const clientType = client?.clientType || 'CONFIDENTIAL';
  const enforcePKCE = client?.enforcePKCE ?? true;
  const isActive = client?.isActive ?? true;

  return (
    <div className="app-workspace py-8 transition-colors">
      {/* Header */}
      <div className="app-workspace-heading flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="app-screen-title break-words min-w-0">
            {clientName}
          </h1>

          {/* Application Type Badge */}
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-neutral-900 text-slate-700 dark:text-neutral-300 border border-slate-200 dark:border-neutral-800">
            {applicationTypeLabel}
          </span>

          {/* Active / Suspended Badge */}
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
              isActive
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
            }`}
          >
            {isActive ? 'Active' : 'Suspended'}
          </span>
        </div>

        {/* Top Actions: Edit Name + Delete */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={openEditModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-black text-xs font-semibold text-slate-700 dark:text-neutral-300 hover:border-[#FA812F] hover:text-[#FA812F] transition-colors cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Name</span>
          </button>

          <button
            type="button"
            onClick={handleDeleteClient}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-black text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{deleting ? 'Deleting…' : 'Delete Client'}</span>
          </button>
        </div>
      </div>

      {/* Main Console Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Credentials, Security & Endpoints */}
        <div className="lg:col-span-6 space-y-6">
          {/* 1. OAUTH CREDENTIALS CARD */}
          <div className="app-panel p-6 sm:p-8">
            <h2 className="app-panel-title mb-4 flex items-center gap-2">
              <Key className="w-5 h-5 text-[#FA812F]" />
              <span>OAuth Client Credentials</span>
            </h2>

            {/* Client ID */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
                Client ID
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={clientId}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900 font-mono text-xs text-slate-900 dark:text-white font-semibold select-all"
                />
                <button
                  onClick={() => copyToClipboard(clientId, 'clientId')}
                  className="p-2 rounded-lg border border-slate-200 dark:border-neutral-800 hover:text-[#FA812F] transition-colors cursor-pointer shrink-0"
                  title="Copy Client ID"
                >
                  {copiedKey === 'clientId' ? (
                    <Check className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Client Secret */}
            {clientType === 'CONFIDENTIAL' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
                  Client Secret
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type={secretRevealed ? 'text' : 'password'}
                    readOnly
                    value={clientSecret}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900 font-mono text-xs text-slate-700 dark:text-neutral-300"
                  />
                  {secretRevealed && (
                    <button
                      onClick={() => copyToClipboard(clientSecret, 'clientSecret')}
                      className="p-2 rounded-lg border border-slate-200 dark:border-neutral-800 hover:text-[#FA812F] transition-colors cursor-pointer shrink-0"
                      title="Copy Secret"
                    >
                      {copiedKey === 'clientSecret' ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  )}
                  <button
                    onClick={handleRotateSecret}
                    disabled={rotating}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-neutral-800 hover:text-[#FA812F] hover:border-[#FA812F] text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-40 transition-colors"
                    title="Rotate Secret"
                  >
                    {rotating ? 'Rotating…' : 'Rotate'}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 dark:text-neutral-500 mt-1.5">
                  Client secret is encrypted at rest using envelope encryption. Click Rotate to generate a new secret if compromised.
                </p>
              </div>
            )}
          </div>

          {/* 2. SECURITY & STATUS */}
          <div className="app-panel p-6 sm:p-8">
            <h2 className="app-panel-title mb-2 flex items-center gap-2">
              <Sliders className="w-5 h-5 text-[#FA812F]" />
              <span>Security & Status</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mb-5">
              Configure PKCE enforcement and whether this client accepts OAuth requests.
            </p>

            <div className="space-y-4">
              {/* PKCE Enforcement (RFC 7636) */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-900/50 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      Enforce PKCE (RFC 7636)
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        enforcePKCE
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'bg-slate-200 dark:bg-neutral-800 text-slate-500 dark:text-neutral-400'
                      }`}
                    >
                      {enforcePKCE ? 'Required' : 'Optional'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
                    Mandates S256 code_challenge on /authorize requests.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleTogglePkce}
                  disabled={togglingPkce}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 bg-white dark:bg-black text-xs font-semibold text-slate-700 dark:text-neutral-300 hover:text-[#FA812F] hover:border-[#FA812F] transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {enforcePKCE ? 'Disable' : 'Enable'}
                </button>
              </div>

              {/* Application Lifecycle Status */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-900/50 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      Client Status
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        isActive
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isActive ? 'Active' : 'Suspended'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
                    {isActive
                      ? 'Accepting OAuth consent and token exchange requests.'
                      : 'Paused; all OAuth handshakes are blocked.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleToggleStatus}
                  disabled={togglingStatus}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 bg-white dark:bg-black text-xs font-semibold text-slate-700 dark:text-neutral-300 hover:text-[#FA812F] hover:border-[#FA812F] transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {isActive ? 'Suspend' : 'Activate'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Origins, Redirect URIs, OIDC Endpoints & SDK Integration */}
        <div className="lg:col-span-6 space-y-6">

          {/* 3.5. AUTHORIZED JAVASCRIPT ORIGINS CARD */}
          <div className="app-panel p-6 sm:p-8">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className="app-panel-title">
                Authorized JavaScript origins
              </h2>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-neutral-900 text-slate-600 dark:text-neutral-300 border border-slate-200 dark:border-neutral-800">
                {applicationTypeLabel}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mb-6">
              For use with requests from a browser (scheme + host + optional port, no path).
            </p>

            <div className="space-y-2 mb-6">
              {javascriptOrigins.length === 0 ? (
                <div className="p-4 rounded-lg border border-dashed border-slate-200 dark:border-neutral-800 text-center text-xs text-slate-400 dark:text-neutral-500">
                  No JavaScript origins added yet.
                </div>
              ) : (
                javascriptOrigins.map((origin) => (
                  <div
                    key={origin}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900 text-xs font-mono text-slate-700 dark:text-neutral-300"
                  >
                    <span className="truncate mr-2">{origin}</span>
                    <button
                      onClick={() => handleRemoveOrigin(origin)}
                      className="text-slate-400 hover:text-rose-500 transition-colors p-1 cursor-pointer shrink-0"
                      title="Remove origin"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddOrigin} className="flex gap-2">
              <input
                type="url"
                required
                value={newOrigin}
                onChange={(e) => setNewOrigin(e.target.value)}
                placeholder="http://localhost:3000"
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="btn-orange px-4 py-2 text-xs font-semibold shrink-0 cursor-pointer flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Origin</span>
              </button>
            </form>
          </div>

          {/* 4. REDIRECT URIs CARD */}
          <div className="app-panel p-6 sm:p-8">
            <h2 className="app-panel-title mb-2">
              Allowed Callback Redirect URIs
            </h2>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mb-6">
              Authorized endpoints that Pramaan may redirect users to after authentication.
            </p>

            {/* List */}
            <div className="space-y-2 mb-6">
              {redirectUris.length === 0 ? (
                <div className="p-4 rounded-lg border border-dashed border-slate-200 dark:border-neutral-800 text-center text-xs text-slate-400 dark:text-neutral-500">
                  No redirect URIs added yet. Add your OAuth callback endpoint below.
                </div>
              ) : (
                redirectUris.map((uri) => (
                  <div
                    key={uri}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900 text-xs font-mono text-slate-700 dark:text-neutral-300"
                  >
                    <span className="truncate mr-2">{uri}</span>
                    <button
                      onClick={() => handleRemoveUri(uri)}
                      className="text-slate-400 hover:text-rose-500 transition-colors p-1 cursor-pointer shrink-0"
                      title="Remove URI"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Add New URI */}
            <form onSubmit={handleAddUri} className="flex gap-2">
              <input
                type="url"
                required
                value={newUri}
                onChange={(e) => setNewUri(e.target.value)}
                placeholder="https://app.example.com/api/auth/callback"
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="btn-orange px-4 py-2 text-xs font-semibold shrink-0 cursor-pointer flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add URI</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Edit Name Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80">
          <div className="app-dialog w-full max-w-md p-6 relative">
            <button
              onClick={() => setShowEditModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-lg bg-orange-500/10 text-[#FA812F] flex items-center justify-center">
                <Edit3 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Edit Client Name
                </h2>
                <p className="text-xs text-slate-500 dark:text-neutral-400">
                  Update the display name for this OAuth client
                </p>
              </div>
            </div>

            <form onSubmit={handleUpdateDetails} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
                  Client Name
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="e.g. Web client 1"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-black text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#FA812F] transition-colors"
                />
              </div>

              <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-100 dark:border-neutral-900">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-neutral-800 text-xs font-semibold text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingDetails}
                  className="btn-orange px-5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {updatingDetails ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
