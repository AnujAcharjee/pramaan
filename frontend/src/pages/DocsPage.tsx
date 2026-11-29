import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  FileText,
  KeyRound,
  Lock,
  Rocket,
  Server,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { DOCS_LIST, resolveDocHref, type DocEntry } from '../data/docsConfig';

const CATEGORY_ORDER: DocEntry['category'][] = [
  'Getting Started',
  'Integration',
  'Reference',
  'Operations',
];

function getDocIcon(slug: string) {
  switch (slug) {
    case 'create-client':
      return <KeyRound className="w-4 h-4 text-[#FA812F]" />;
    case 'signup-flow':
      return <Lock className="w-4 h-4 text-blue-500" />;
    case 'sdk-guide':
      return <Terminal className="w-4 h-4 text-emerald-500" />;
    case 'api-reference':
      return <FileText className="w-4 h-4 text-purple-500" />;
    case 'security':
      return <ShieldCheck className="w-4 h-4 text-amber-500" />;
    case 'deployment':
      return <Server className="w-4 h-4 text-rose-500" />;
    default:
      return <BookOpen className="w-4 h-4 text-[#FA812F]" />;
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

export function DocsPage() {
  const { slug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();

  const activeIndex = slug ? DOCS_LIST.findIndex((doc) => doc.slug === slug) : -1;
  const activeDoc = activeIndex >= 0 ? DOCS_LIST[activeIndex] : null;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  const prevDoc = activeIndex > 0 ? DOCS_LIST[activeIndex - 1] : null;
  const nextDoc =
    activeIndex >= 0 && activeIndex < DOCS_LIST.length - 1 ? DOCS_LIST[activeIndex + 1] : null;

  return (
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
          {/* Mobile Doc Selector */}
          <div className="lg:hidden">
            <label
              htmlFor="mobile-doc-select"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400 mb-2"
            >
              Documentation Guide
            </label>
            <select
              id="mobile-doc-select"
              value={activeDoc ? activeDoc.slug : ''}
              onChange={(e) => {
                const target = e.target.value;
                navigate(target ? `/docs/${target}` : '/docs');
              }}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-sm font-medium focus:outline-none focus:border-[#FA812F]"
            >
              <option value="">Documentation Overview</option>
              {DOCS_LIST.map((doc) => (
                <option key={doc.slug} value={doc.slug}>
                  {doc.shortTitle} — {doc.title}
                </option>
              ))}
            </select>
          </div>

          {/* Persistent Desktop Sidebar */}
          <aside className="hidden lg:block w-64 shrink-0">
            <div className="sticky top-24 space-y-6">
              <div>
                <Link
                  to="/docs"
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    !activeDoc
                      ? 'bg-orange-50 dark:bg-orange-950/30 text-[#FA812F]'
                      : 'text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-900'
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Overview</span>
                </Link>
              </div>

              {CATEGORY_ORDER.map((category) => {
                const items = DOCS_LIST.filter((d) => d.category === category);
                if (items.length === 0) return null;

                return (
                  <div key={category} className="space-y-1.5">
                    <h3 className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-neutral-500">
                      {category}
                    </h3>
                    <ul className="space-y-1">
                      {items.map((doc) => {
                        const isActive = activeDoc?.slug === doc.slug;
                        return (
                          <li key={doc.slug}>
                            <Link
                              to={`/docs/${doc.slug}`}
                              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                                isActive
                                  ? 'bg-orange-50 dark:bg-orange-950/30 text-[#FA812F] font-semibold'
                                  : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-neutral-900'
                              }`}
                            >
                              {getDocIcon(doc.slug)}
                              <span className="truncate">{doc.shortTitle}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}

              <div className="pt-4 border-t border-slate-200 dark:border-neutral-800 px-3 space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-neutral-500">
                  Protocol Discovery
                </p>
                <a
                  href="/.well-known/openid-configuration"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between text-xs font-mono text-slate-600 dark:text-neutral-400 hover:text-[#FA812F]"
                >
                  <span>openid-configuration</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href="/.well-known/jwks.json"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between text-xs font-mono text-slate-600 dark:text-neutral-400 hover:text-[#FA812F]"
                >
                  <span>jwks.json</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </aside>

          {/* Main Content Area */}
          <main className="flex-1 min-w-0">
            {!activeDoc ? (
              /* Documentation Hub Overview */
              <div className="space-y-10">
                <div className="space-y-3 pb-6 border-b border-slate-200 dark:border-neutral-800">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-900/50 text-xs font-semibold text-[#FA812F]">
                    <Rocket className="w-3.5 h-3.5" />
                    <span>Pramaan Documentation</span>
                  </div>
                  <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                    Developer & Protocol Guides
                  </h1>
                  <p className="text-base sm:text-lg text-slate-600 dark:text-neutral-400 max-w-3xl">
                    Everything you need to register OAuth 2.0 / OpenID Connect applications,
                    integrate the official TypeScript SDK, harden production security, and
                    self-host Pramaan.
                  </p>
                </div>

                {/* Guide Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {DOCS_LIST.map((doc) => (
                    <Link
                      key={doc.slug}
                      to={`/docs/${doc.slug}`}
                      className="group p-6 rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:border-[#FA812F] dark:hover:border-[#FA812F] transition-all flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                            {getDocIcon(doc.slug)}
                            <span>{doc.category}</span>
                          </span>
                          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#FA812F] group-hover:translate-x-0.5 transition-all" />
                        </div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-[#FA812F] transition-colors">
                          {doc.title}
                        </h2>
                        <p className="text-sm text-slate-600 dark:text-neutral-400 leading-relaxed">
                          {doc.description}
                        </p>
                      </div>
                      <div className="pt-4 mt-4 border-t border-slate-100 dark:border-neutral-900 text-xs font-semibold text-[#FA812F]">
                        Read guide →
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Quick OIDC Endpoints Card */}
                <div className="p-6 rounded-2xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950 space-y-4">
                  <h2 className="text-base font-bold">Standard OIDC & OAuth 2.0 Endpoints</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                    <div className="p-3 rounded-lg bg-white dark:bg-black border border-slate-200 dark:border-neutral-800">
                      <span className="text-slate-400 block mb-1">Discovery</span>
                      <span className="text-slate-900 dark:text-neutral-100">
                        /.well-known/openid-configuration
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-white dark:bg-black border border-slate-200 dark:border-neutral-800">
                      <span className="text-slate-400 block mb-1">JWKS</span>
                      <span className="text-slate-900 dark:text-neutral-100">
                        /.well-known/jwks.json
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-white dark:bg-black border border-slate-200 dark:border-neutral-800">
                      <span className="text-slate-400 block mb-1">Authorization</span>
                      <span className="text-slate-900 dark:text-neutral-100">
                        /api/oauth/authorize
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-white dark:bg-black border border-slate-200 dark:border-neutral-800">
                      <span className="text-slate-400 block mb-1">Token Exchange</span>
                      <span className="text-slate-900 dark:text-neutral-100">/api/oauth/token</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Individual Markdown Guide View */
              <article className="max-w-3xl">
                {/* Breadcrumb */}
                <nav className="flex items-center gap-2 text-xs text-slate-500 dark:text-neutral-400 mb-6">
                  <Link to="/docs" className="hover:text-[#FA812F] transition-colors">
                    Docs
                  </Link>
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span>{activeDoc.category}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span className="text-slate-900 dark:text-white font-medium">
                    {activeDoc.title}
                  </span>
                </nav>

                {/* Markdown Renderer */}
                <div className="docs-markdown space-y-4">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      h1: ({ children }) => (
                        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white pb-4 mb-6 border-b border-slate-200 dark:border-neutral-800">
                          {children}
                        </h1>
                      ),
                      h2: ({ children }) => (
                        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-10 mb-4 pt-2">
                          {children}
                        </h2>
                      ),
                      h3: ({ children }) => (
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-7 mb-3">
                          {children}
                        </h3>
                      ),
                      h4: ({ children }) => (
                        <h4 className="text-base font-semibold text-slate-900 dark:text-white mt-5 mb-2">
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
                <div className="mt-14 pt-6 border-t border-slate-200 dark:border-neutral-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {prevDoc ? (
                    <Link
                      to={`/docs/${prevDoc.slug}`}
                      className="p-4 rounded-xl border border-slate-200 dark:border-neutral-800 hover:border-[#FA812F] transition-colors flex flex-col gap-1"
                    >
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-neutral-400">
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Previous</span>
                      </span>
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {prevDoc.title}
                      </span>
                    </Link>
                  ) : (
                    <div />
                  )}

                  {nextDoc ? (
                    <Link
                      to={`/docs/${nextDoc.slug}`}
                      className="p-4 rounded-xl border border-slate-200 dark:border-neutral-800 hover:border-[#FA812F] transition-colors flex flex-col items-end text-right gap-1"
                    >
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-neutral-400">
                        <span>Next</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {nextDoc.title}
                      </span>
                    </Link>
                  ) : (
                    <div />
                  )}
                </div>
              </article>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
