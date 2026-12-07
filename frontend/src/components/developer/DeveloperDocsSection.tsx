import { useState, useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Server,
  Terminal,
  Copy,
  Check,
  ExternalLink,
  Rocket,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Lock,
  FileText,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';
import { DOCS_LIST, resolveDocHref } from '../../data/docsConfig';

interface DeveloperDocsSectionProps {
  activeDocSlug: string;
  onSelectDoc: (slug: string) => void;
}

export function getDocIcon(slug: string) {
  switch (slug) {
    case 'get-started':
      return <Rocket className="w-3.5 h-3.5 text-[#FA812F]" />;
    case 'create-client':
      return <KeyRound className="w-3.5 h-3.5 text-[#FA812F]" />;
    case 'signup-flow':
      return <Lock className="w-3.5 h-3.5 text-blue-500" />;
    case 'sdk-guide':
      return <Terminal className="w-3.5 h-3.5 text-emerald-500" />;
    case 'api-reference':
      return <FileText className="w-3.5 h-3.5 text-purple-500" />;
    case 'security':
      return <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />;
    case 'deployment':
      return <Server className="w-3.5 h-3.5 text-rose-500" />;
    default:
      return <BookOpen className="w-3.5 h-3.5 text-[#FA812F]" />;
  }
}

function CodeBlock({ children, className }: { children: ReactNode; className?: string }) {
  const [copied, setCopied] = useState(false);
  const rawCode = String(children).replace(/\n$/, '');
  const language = className?.replace('language-', '') || 'text';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="my-5 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-950 overflow-hidden shadow-xs">
      <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs text-slate-400">
        <span className="font-mono uppercase tracking-wider text-[11px]">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
          aria-label="Copy code"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-xs sm:text-sm leading-relaxed text-slate-100 font-mono m-0">
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}

export function DeveloperDocsSection({
  activeDocSlug,
  onSelectDoc,
}: DeveloperDocsSectionProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const activeIndex = DOCS_LIST.findIndex((doc) => doc.slug === activeDocSlug);
  const activeDoc = activeIndex >= 0 ? DOCS_LIST[activeIndex] : null;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeDocSlug]);

  const origin = window.location.origin;
  const endpoints = [
    {
      key: 'auth_ep',
      label: 'Authorization Endpoint (GET)',
      url: `${origin}/api/oauth/authorize`,
    },
    {
      key: 'tok_ep',
      label: 'Token Endpoint (POST)',
      url: `${origin}/api/oauth/token`,
    },
    {
      key: 'userinfo_ep',
      label: 'Userinfo Endpoint (GET)',
      url: `${origin}/userinfo`,
    },
    {
      key: 'disc_ep',
      label: 'Discovery Document (.well-known)',
      url: `${origin}/.well-known/openid-configuration`,
    },
    {
      key: 'jwks_ep',
      label: 'JWKS URI (Public Signing Keys)',
      url: `${origin}/.well-known/jwks.json`,
    },
  ];

  const sdkSnippet = `import { PramaanClient } from '@anuj304/pramaan';

const client = new PramaanClient({
  clientId: process.env.PRAMAAN_CLIENT_ID!,
  clientSecret: process.env.PRAMAAN_CLIENT_SECRET!, // Omit for public PKCE clients
  redirectUri: 'http://localhost:3000/api/auth/callback',
  issuer: '${origin}',
});`;

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  if (activeDoc) {
    const prevSlug = activeIndex === 0 ? 'get-started' : DOCS_LIST[activeIndex - 1]?.slug;
    const prevTitle = activeIndex === 0 ? 'Get Started' : DOCS_LIST[activeIndex - 1]?.title;
    const nextDoc = activeIndex < DOCS_LIST.length - 1 ? DOCS_LIST[activeIndex + 1] : null;

    return (
      <article className="space-y-6 max-w-4xl">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-slate-500 dark:text-neutral-400 pb-4 border-b border-slate-200 dark:border-neutral-800">
          <button
            type="button"
            onClick={() => onSelectDoc('get-started')}
            className="hover:text-[#FA812F] transition-colors cursor-pointer"
          >
            Documentation
          </button>
          <ChevronRight className="w-3.5 h-3.5" />
          <span>{activeDoc.category}</span>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-slate-900 dark:text-white font-semibold">{activeDoc.title}</span>
        </nav>

        {/* Markdown Content */}
        <div className="docs-markdown space-y-4">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              h1: ({ children }) => (
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white pb-4 mb-6 border-b border-slate-200 dark:border-neutral-800">
                  {children}
                </h1>
              ),
              h2: ({ children }) => (
                <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white mt-9 mb-3 pt-2">
                  {children}
                </h2>
              ),
              h3: ({ children }) => (
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-6 mb-2.5">
                  {children}
                </h3>
              ),
              h4: ({ children }) => (
                <h4 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white mt-4 mb-2">
                  {children}
                </h4>
              ),
              p: ({ children }) => (
                <p className="text-sm sm:text-base text-slate-700 dark:text-neutral-300 leading-7 my-3">
                  {children}
                </p>
              ),
              ul: ({ children }) => (
                <ul className="list-disc pl-6 space-y-2 text-sm sm:text-base text-slate-700 dark:text-neutral-300 my-4">
                  {children}
                </ul>
              ),
              ol: ({ children }) => (
                <ol className="list-decimal pl-6 space-y-2 text-sm sm:text-base text-slate-700 dark:text-neutral-300 my-4">
                  {children}
                </ol>
              ),
              li: ({ children }) => <li className="leading-7">{children}</li>,
              hr: () => <hr className="my-8 border-slate-200 dark:border-neutral-800" />,
              img: ({ src, alt }) => (
                <img
                  src={src}
                  alt={alt || ''}
                  className="w-full rounded-xl border border-slate-200 dark:border-neutral-800 my-6 shadow-xs"
                />
              ),
              blockquote: ({ children }) => (
                <blockquote className="my-5 pl-4 pr-4 py-3 border-l-4 border-[#FA812F] bg-orange-50/60 dark:bg-orange-950/20 rounded-r-lg text-sm text-slate-700 dark:text-neutral-300">
                  {children}
                </blockquote>
              ),
              table: ({ children }) => (
                <div className="my-6 overflow-x-auto rounded-xl border border-slate-200 dark:border-neutral-800">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    {children}
                  </table>
                </div>
              ),
              thead: ({ children }) => (
                <thead className="bg-slate-50 dark:bg-neutral-900 border-b border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-white font-semibold">
                  {children}
                </thead>
              ),
              th: ({ children }) => <th className="px-4 py-3 font-semibold">{children}</th>,
              td: ({ children }) => (
                <td className="px-4 py-3 border-t border-slate-100 dark:border-neutral-900 text-slate-700 dark:text-neutral-300 align-top">
                  {children}
                </td>
              ),
              code: ({ className, children, ...props }) => {
                const isBlock = Boolean(className?.startsWith('language-'));
                if (isBlock) {
                  return <CodeBlock className={className}>{children}</CodeBlock>;
                }
                return (
                  <code
                    className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-[13px] font-mono text-[#FA812F]"
                    {...props}
                  >
                    {children}
                  </code>
                );
              },
              pre: ({ children }) => <>{children}</>,
              a: ({ href, children }) => {
                const { internalRoute, externalUrl } = resolveDocHref(href);
                if (internalRoute) {
                  return (
                    <Link
                      to={internalRoute}
                      className="text-[#FA812F] font-medium hover:underline"
                    >
                      {children}
                    </Link>
                  );
                }
                return (
                  <a
                    href={externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#FA812F] font-medium hover:underline inline-flex items-center gap-1"
                  >
                    <span>{children}</span>
                    <ExternalLink className="w-3 h-3 inline" />
                  </a>
                );
              },
            }}
          >
            {activeDoc.content}
          </ReactMarkdown>
        </div>

        {/* Previous / Next Navigation */}
        <div className="mt-12 pt-6 border-t border-slate-200 dark:border-neutral-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {prevSlug && prevTitle ? (
            <button
              type="button"
              onClick={() => onSelectDoc(prevSlug)}
              className="p-4 rounded-xl border border-slate-200 dark:border-neutral-800 hover:border-[#FA812F] transition-colors flex flex-col items-start text-left gap-1 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-neutral-400">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </span>
              <span className="text-sm font-bold text-slate-900 dark:text-white">{prevTitle}</span>
            </button>
          ) : (
            <div />
          )}

          {nextDoc ? (
            <button
              type="button"
              onClick={() => onSelectDoc(nextDoc.slug)}
              className="p-4 rounded-xl border border-slate-200 dark:border-neutral-800 hover:border-[#FA812F] transition-colors flex flex-col items-end text-right gap-1 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-neutral-400">
                <span>Next</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {nextDoc.title}
              </span>
            </button>
          ) : (
            <div />
          )}
        </div>
      </article>
    );
  }

  /* Get Started View */
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-2 pb-5 border-b border-slate-200 dark:border-neutral-800">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-900/50 text-xs font-semibold text-[#FA812F]">
          <Rocket className="w-3.5 h-3.5" />
          <span>Get Started</span>
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Pramaan Developer Documentation
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-neutral-400 max-w-3xl">
          Everything you need to configure OAuth 2.0 / OIDC projects and clients, connect the official TypeScript SDK, verify domains, and deploy to production.
        </p>
      </div>

      {/* Quickstart Flow Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-black space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#FA812F]">Step 1</span>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Create a Project & Branding</h3>
          <p className="text-xs text-slate-500 dark:text-neutral-400 leading-relaxed">
            Set your app name, verified support email, consent logo, and authorized domain in Branding.
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-black space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#FA812F]">Step 2</span>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Create an OAuth Client ID</h3>
          <p className="text-xs text-slate-500 dark:text-neutral-400 leading-relaxed">
            Pick your application type, add Authorized JavaScript origins and Redirect URIs, and save your credentials.
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-black space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#FA812F]">Step 3</span>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Connect SDK or OIDC Endpoints</h3>
          <p className="text-xs text-slate-500 dark:text-neutral-400 leading-relaxed">
            Initialize <code className="font-mono">@anuj304/pramaan</code> or point your OIDC library to the discovery document below.
          </p>
        </div>
      </div>

      {/* OAuth 2.0 & OIDC Endpoints */}
      <div className="app-panel p-6 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Server className="w-4 h-4 text-[#FA812F]" />
            <span>OAuth 2.0 & OIDC Endpoints</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
            Standard protocol URLs shared across all clients in your project.
          </p>
        </div>

        <div className="space-y-2.5 font-mono text-xs">
          {endpoints.map((ep) => (
            <div
              key={ep.key}
              className="p-3 rounded-lg border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-neutral-400 block font-sans mb-0.5">
                  {ep.label}
                </span>
                <span className="text-slate-800 dark:text-neutral-200 break-all">{ep.url}</span>
              </div>
              <button
                type="button"
                onClick={() => copy(ep.url, ep.key)}
                className="p-1.5 rounded-lg border border-transparent hover:border-slate-300 dark:hover:border-neutral-700 text-slate-400 hover:text-[#FA812F] cursor-pointer shrink-0 transition-colors"
                title="Copy URL"
              >
                {copiedKey === ep.key ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* SDK Integration Example */}
      <div className="app-panel p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Terminal className="w-4 h-4 text-[#FA812F]" />
              <span>Integration Example (@anuj304/pramaan)</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
              Install the official Pramaan SDK (<code className="font-mono">bun add @anuj304/pramaan</code>) and initialize it with your client credentials.
            </p>
          </div>
          <button
            type="button"
            onClick={() => copy(sdkSnippet, 'sdk_snippet')}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-800 hover:border-[#FF9644] text-xs font-semibold text-slate-700 dark:text-neutral-300 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            {copiedKey === 'sdk_snippet' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        <pre className="p-4 rounded-xl bg-slate-100 dark:bg-neutral-900 border border-slate-300 dark:border-neutral-800 text-xs font-mono text-slate-800 dark:text-neutral-200 overflow-x-auto leading-relaxed">
          {sdkSnippet}
        </pre>
      </div>

      {/* Detailed Guides Grid */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Detailed Guides & Reference</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DOCS_LIST.map((doc) => (
            <button
              key={doc.slug}
              type="button"
              onClick={() => onSelectDoc(doc.slug)}
              className="group p-5 rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-black hover:border-[#FA812F] text-left transition-all flex flex-col justify-between cursor-pointer"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                    {getDocIcon(doc.slug)}
                    <span>{doc.category}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#FA812F] group-hover:translate-x-0.5 transition-all" />
                </div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#FA812F] transition-colors">
                  {doc.title}
                </h4>
                <p className="text-xs text-slate-500 dark:text-neutral-400 leading-relaxed">
                  {doc.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
