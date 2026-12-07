import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, MotionConfig, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Globe,
  KeyRound,
  Layers,
  Lock,
  Play,
  Server,
  ShieldCheck,
  Terminal,
  User,
} from 'lucide-react';
import { PramaanLogo } from '../components/PramaanLogo';
import { useAuth } from '../context/AuthContext';
import './LandingPage.css';

const INSTALL_COMMAND = 'npm install @anuj304/pramaan';
const DEMO_ASSET = 'https://res.cloudinary.com/ddsbhdeju/video/upload';
const DEMO_POSTER = DEMO_ASSET + '/so_0,f_auto,q_auto,w_1200/Video_Project_3_houcs8.jpg';

const FLOW_STEPS = [
  {
    title: 'Authorize',
    description: 'Your app sends the browser to Pramaan with a PKCE challenge and state.',
    from: 'Your app',
    to: 'Pramaan',
    method: 'GET',
    packet: '/api/oauth/authorize?code_challenge=…&code_challenge_method=S256&state=…',
  },
  {
    title: 'Sign in and consent',
    description: 'After the user signs in and grants access, Pramaan returns an authorization code to your callback.',
    from: 'Pramaan',
    to: 'Your callback',
    method: '302',
    packet: '/callback?code=…&state=…',
  },
  {
    title: 'Exchange and verify',
    description: 'Your app exchanges the code and PKCE verifier for tokens, then verifies the ID token using Pramaan’s public keys.',
    from: 'Your app',
    to: 'Pramaan',
    method: 'POST',
    packet: '/api/oauth/token',
  },
];

const SDK_STEPS = [
  {
    title: 'Configure the client',
    label: 'Configure',
    code: `import { PramaanClient } from '@anuj304/pramaan';

const pramaan = new PramaanClient({
  issuer: 'https://pramaan.anujacharjee.com',
  clientId: process.env.PRAMAAN_CLIENT_ID!,
  clientSecret: process.env.PRAMAAN_CLIENT_SECRET!,
  redirectUri: 'https://app.example.com/api/auth/callback',
});`,
  },
  {
    title: 'Start sign-in',
    label: 'Start sign-in',
    code: `app.get('/login', async (req, res) => {
  const { url, transaction } =
    await pramaan.createAuthorizationRequest({
      scope: ['openid', 'profile', 'email'],
    });

  req.session.pramaan_tx = transaction;
  res.redirect(url);
});`,
  },
  {
    title: 'Handle the callback',
    label: 'Callback',
    code: `app.get('/api/auth/callback', async (req, res) => {
  const tokens = await pramaan.handleCallback({
    code: req.query.code,
    state: req.query.state,
    transaction: req.session.pramaan_tx,
  });

  const user = await pramaan.getUserInfo(tokens.accessToken);
  res.json({ user });
});`,
  },
];

const EXAMPLE_CODE = SDK_STEPS.map(({ code }) => code).join('\n\n');

const PORTALS = [
  {
    title: 'Developer Hub',
    description: 'Organize apps into projects, configure OAuth clients, and manage sign-in branding.',
    details: 'Web · Android · iOS · Desktop',
    link: '/developer',
    label: 'Open Developer Hub',
    Icon: Terminal,
  },
  {
    title: 'Account Portal',
    description: 'Update your profile and password, review active sessions, and remove app access.',
    details: 'Profile · Sessions · Connected apps',
    link: '/account',
    label: 'Open Account Portal',
    Icon: User,
  },
];

const FEATURES = [
  { title: 'OAuth 2.0 and OpenID Connect', description: 'Integrate with standard OIDC client libraries.', Icon: Layers },
  { title: 'PKCE with SHA-256', description: 'Bind each authorization code to the client that requested it.', Icon: Lock },
  { title: 'Signing key rotation', description: 'Rotate RS256 and ES256 keys and publish them through JWKS.', Icon: KeyRound },
  { title: 'DNS domain verification', description: 'Prove domain ownership with a DNS TXT record.', Icon: Globe },
  { title: 'Session management', description: 'Separate short-lived access from the longer identity session.', Icon: ShieldCheck },
  { title: 'Redis-backed storage', description: 'Store authorization codes, rate-limit counters, and sessions.', Icon: Server },
];

function CopyButton({ value, label, command }: { value: string; label: string; command?: boolean }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  useEffect(() => {
    if (status === 'idle') return;
    const reset = window.setTimeout(() => setStatus('idle'), 2500);
    return () => window.clearTimeout(reset);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus('copied');
    } catch {
      setStatus('error');
    }
  }

  return (
    <div>
      <button type="button" className="landing-copy" onClick={copy} aria-label={label}>
        {command && <Terminal size={16} />}
        {command ? <code>{value}</code> : <span>{status === 'copied' ? 'Copied' : label}</span>}
        {status === 'copied' ? <Check size={15} /> : <Copy size={15} />}
      </button>
      <span role="status" className={status === 'error' ? 'landing-copy-error' : 'sr-only'}>
        {status === 'copied' && 'Copied to clipboard.'}
        {status === 'error' && 'Couldn’t copy to the clipboard. You can select and copy the text manually.'}
      </span>
    </div>
  );
}

function ProductDemo() {
  const [showVideo, setShowVideo] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (showVideo) videoRef.current?.focus({ preventScroll: true });
  }, [showVideo]);

  return (
    <div className="landing-demo">
      {showVideo ? (
        <video
          ref={videoRef}
          aria-label="OpenSpace sign-in demo"
          tabIndex={0}
          controls
          autoPlay
          muted
          playsInline
          poster={DEMO_POSTER}
          src={DEMO_ASSET + '/Video_Project_3_houcs8.mp4'}
          onError={() => setVideoFailed(true)}
        />
      ) : (
        <button className="landing-demo-cover" type="button" onClick={() => setShowVideo(true)}>
          <img
            src={DEMO_POSTER}
            alt=""
            loading="lazy"
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
          />
          <span className="landing-demo-play">
            <Play size={18} fill="currentColor" />
            Play demo
          </span>
        </button>
      )}
      {videoFailed && (
        <p role="status" className="landing-demo-error">The demo video couldn’t load.</p>
      )}
    </div>
  );
}

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const reduceMotion = useReducedMotion();
  const [activeFlowStep, setActiveFlowStep] = useState(0);
  const [activeSdkStep, setActiveSdkStep] = useState(0);
  const flow = FLOW_STEPS[activeFlowStep];
  const snippet = SDK_STEPS[activeSdkStep];
  const startUrl = isAuthenticated ? '/developer' : '/signup';
  const startLabel = isAuthenticated ? 'Open Developer Hub' : 'Get started';

  return (
    <MotionConfig reducedMotion="user" transition={{ type: 'spring', bounce: 0, duration: 0.35 }}>
      <div className="landing-page">
        <section id="hero" className="landing-shell landing-hero" aria-labelledby="landing-title">
          <div className="landing-hero-copy">
            <p className="landing-eyebrow"><span /> Open-source identity provider</p>
            <h1 id="landing-title">Identity for the apps you build.</h1>
            <p className="landing-lead">
              Add sign-in to your apps with OAuth 2.0, OpenID Connect, and Pramaan’s TypeScript SDK.
            </p>
            <div className="landing-actions">
              <Link to={startUrl} className="landing-button landing-button-primary">
                {startLabel}<ArrowRight size={17} />
              </Link>
              <a href="#demo" className="landing-button landing-button-secondary">
                <Play size={15} /> Watch demo
              </a>
            </div>
            <CopyButton value={INSTALL_COMMAND} label="Copy install command" command />
          </div>

          <figure className="landing-stage">
            <figcaption className="landing-stage-caption">
              <span className="landing-stage-dot" /> Identity exchange
            </figcaption>
            <div className="landing-stage-flow">
              <div className="landing-stage-node">
                <span className="landing-stage-icon"><Terminal size={23} /></span>
                Your app
              </div>
              <div className="landing-stage-connector" aria-hidden="true"><ArrowRight size={13} /></div>
              <div className="landing-stage-node">
                <span className="landing-stage-logo"><PramaanLogo size="xl" withText={false} /></span>
                Pramaan
              </div>
              <div className="landing-stage-connector" aria-hidden="true"><ArrowRight size={13} /></div>
              <div className="landing-stage-node">
                <span className="landing-stage-icon landing-stage-verified"><ShieldCheck size={23} /></span>
                Verified identity
              </div>
            </div>
          </figure>
        </section>

        <div className="landing-shell">
          <ul className="landing-proof" aria-label="Built-in capabilities">
            <li><Lock /><div><strong>PKCE by default</strong><span>SHA-256 code challenges</span></div></li>
            <li><KeyRound /><div><strong>Automatic key rotation</strong><span>Published through JWKS</span></div></li>
            <li><Globe /><div><strong>Domain verification</strong><span>Ownership via DNS TXT</span></div></li>
          </ul>
        </div>

        <section id="how-it-works" className="landing-shell landing-section landing-split" aria-labelledby="landing-flow-title">
          <div>
            <p className="landing-eyebrow">How it works</p>
            <h2 id="landing-flow-title">From sign-in<br className="hidden lg:block" /> to verified identity.</h2>
            <p className="landing-intro">Follow the OpenID Connect authorization code flow.</p>
            <div className="landing-flow-steps" role="group" aria-label="Authorization steps">
              {FLOW_STEPS.map((step, index) => {
                const selected = index === activeFlowStep;
                return (
                  <button
                    key={step.title}
                    type="button"
                    aria-pressed={selected}
                    aria-controls="landing-flow-panel"
                    onClick={() => setActiveFlowStep(index)}
                  >
                    <span className="landing-step-num">{index + 1}</span>
                    {step.title}
                    {selected && !reduceMotion && <motion.span className="landing-flow-selection" layoutId="landing-flow-selection" aria-hidden="true" />}
                    <ArrowRight size={16} className="landing-step-arrow" />
                  </button>
                );
              })}
            </div>
          </div>
          <article id="landing-flow-panel" className="landing-flow-panel" aria-live="polite" aria-atomic="true">
            <motion.div
              key={flow.title}
              initial={reduceMotion ? false : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="landing-flow-route">
                <span>{flow.from}</span><ArrowRight size={17} /><span>{flow.to}</span>
              </div>
              <h3>{flow.title}</h3>
              <p>{flow.description}</p>
              <div className="landing-packet"><span>{flow.method}</span><code>{flow.packet}</code></div>
            </motion.div>
          </article>
        </section>

        <section id="playground" className="landing-shell landing-section landing-split landing-sdk" aria-labelledby="landing-sdk-title">
          <div>
            <p className="landing-eyebrow">TypeScript SDK</p>
            <h2 id="landing-sdk-title">From install to callback.</h2>
            <p className="landing-intro">The SDK generates PKCE challenges, checks state, and verifies ID tokens. This example uses Express.</p>
            <div className="landing-actions">
              <Link to="/developer?tab=docs&doc=sdk-guide" className="landing-text-link">
                Read the SDK guide <ArrowRight size={16} />
              </Link>
              <a href="https://github.com/anuj304/Pramaan-IdP/tree/main/application/sdk" target="_blank" rel="noreferrer" className="landing-text-link landing-text-link-muted">
                View source <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
          <div className="landing-code-panel">
            <div className="landing-code-steps" role="group" aria-label="SDK example steps">
              {SDK_STEPS.map((step, index) => (
                <button
                  key={step.title}
                  type="button"
                  aria-label={step.title}
                  aria-pressed={index === activeSdkStep}
                  aria-controls="landing-code-example"
                  onClick={() => setActiveSdkStep(index)}
                >
                  {step.label}
                </button>
              ))}
            </div>
            <div className="landing-code-toolbar">
              <span><Terminal size={15} /><code>auth.ts</code></span>
              <CopyButton value={EXAMPLE_CODE} label="Copy example" />
            </div>
            <pre id="landing-code-example" tabIndex={0} aria-label={snippet.title}><code>
              {snippet.code.split(/('[^']*'|\b(?:import|from|const|new|async|await)\b)/).map((part, index) =>
                index % 2 === 0 ? part : (
                  <span key={index} className={part.startsWith("'") ? 'landing-code-string' : 'landing-code-keyword'}>{part}</span>
                ),
              )}
            </code></pre>
          </div>
        </section>

        <section id="portals" className="landing-shell landing-section" aria-labelledby="landing-portals-title">
          <div className="landing-section-heading">
            <p className="landing-eyebrow">Workspaces</p>
            <h2 id="landing-portals-title">Manage apps and accounts.</h2>
          </div>
          <div className="landing-portals">
            {PORTALS.map(({ title, description, details, link, label, Icon }) => (
              <article className="landing-portal" key={title}>
                <span className="landing-portal-icon"><Icon size={23} /></span>
                <h3>{title}</h3>
                <p>{description}</p>
                <p className="landing-portal-details">{details}</p>
                <Link to={link} className="landing-text-link">{label} <ArrowRight size={16} /></Link>
              </article>
            ))}
          </div>
        </section>

        <section id="demo" className="landing-shell landing-section landing-split" aria-labelledby="landing-demo-title">
          <div>
            <p className="landing-eyebrow">Product demo</p>
            <h2 id="landing-demo-title">See sign-in in OpenSpace.</h2>
            <p className="landing-intro">Watch how OpenSpace uses Pramaan to sign in its users.</p>
          </div>
          <ProductDemo />
        </section>

        <section id="features" className="landing-shell landing-section" aria-labelledby="landing-features-title">
          <div className="landing-section-heading">
            <p className="landing-eyebrow">Why Pramaan</p>
            <h2 id="landing-features-title">Security built into sign-in.</h2>
          </div>
          <ul className="landing-features">
            {FEATURES.map(({ title, description, Icon }) => (
              <li key={title}>
                <Icon size={21} />
                <div><h3>{title}</h3><p>{description}</p></div>
              </li>
            ))}
          </ul>
        </section>

        <section className="landing-shell landing-section landing-close" aria-labelledby="landing-close-title">
          <PramaanLogo size="lg" withText={false} />
          <h2 id="landing-close-title">Add sign-in to your app.</h2>
          <div className="landing-actions">
            <Link to={startUrl} className="landing-button landing-button-primary">
              {startLabel} <ArrowRight size={17} />
            </Link>
            <Link to="/developer?tab=docs" className="landing-button landing-button-secondary">
              Read documentation
            </Link>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}
