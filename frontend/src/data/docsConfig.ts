import createClientMd from '../content/docs/01-create-client.md?raw';
import signupFlowMd from '../content/docs/02-signup-flow.md?raw';
import sdkGuideMd from '../content/docs/03-sdk-guide.md?raw';
import apiReferenceMd from '../content/docs/04-api-reference.md?raw';
import securityMd from '../content/docs/05-security.md?raw';
import deploymentMd from '../content/docs/deployment.md?raw';

export interface DocEntry {
  slug: string;
  title: string;
  shortTitle: string;
  category: 'Getting Started' | 'Integration' | 'Reference' | 'Operations';
  description: string;
  content: string;
}

export const DOCS_LIST: DocEntry[] = [
  {
    slug: 'create-client',
    title: 'Registering an OAuth Client',
    shortTitle: '01. Create Client',
    category: 'Getting Started',
    description:
      'Create OAuth 2.0 / OIDC clients in the Developer Hub, rotate secrets, configure redirect URIs, and verify custom domains via DNS TXT.',
    content: createClientMd,
  },
  {
    slug: 'signup-flow',
    title: 'Manual Protocol & Sign-in Flow',
    shortTitle: '02. Protocol Flow',
    category: 'Integration',
    description:
      'Step-by-step walkthrough of the RFC 6749 Authorization Code Grant with PKCE, consent handshake, token exchange, and UserInfo.',
    content: signupFlowMd,
  },
  {
    slug: 'sdk-guide',
    title: 'Official TypeScript SDK Guide',
    shortTitle: '03. SDK Guide',
    category: 'Integration',
    description:
      'Integrate @anuj304/pramaan into Node.js, Bun, and Express apps with automatic PKCE, state/nonce management, and JWKS verification.',
    content: sdkGuideMd,
  },
  {
    slug: 'api-reference',
    title: 'API & Claims Reference',
    shortTitle: '04. API Reference',
    category: 'Reference',
    description:
      'Complete specification of OIDC discovery, JWKS, OAuth endpoints, headless REST v1 routes, claim schemas, and error codes.',
    content: apiReferenceMd,
  },
  {
    slug: 'security',
    title: 'Security & Best Practices',
    shortTitle: '05. Security',
    category: 'Reference',
    description:
      'Threat model, PKCE S256 rationale, timing-safe state comparison, envelope encryption, and production hardening checklist.',
    content: securityMd,
  },
  {
    slug: 'deployment',
    title: 'Self-Hosting & Deployment Guide',
    shortTitle: '06. Deployment',
    category: 'Operations',
    description:
      'Deploy Pramaan backend on AWS EC2 with Docker, Caddy reverse proxy, Grafana Alloy logging, and frontend SPA on Vercel.',
    content: deploymentMd,
  },
];

const MD_FILENAME_TO_SLUG: Record<string, string> = {
  '01-create-client.md': 'create-client',
  '02-signup-flow.md': 'signup-flow',
  '03-sdk-guide.md': 'sdk-guide',
  '04-api-reference.md': 'api-reference',
  '05-security.md': 'security',
  'deployment.md': 'deployment',
};

export function resolveDocHref(href?: string): { internalRoute?: string; externalUrl?: string } {
  if (!href) return {};

  if (href.startsWith('#')) {
    return { internalRoute: href };
  }

  if (href.startsWith('http://') || href.startsWith('https://')) {
    return { externalUrl: href };
  }

  const [pathPart, hashPart] = href.split('#');
  const fileName = pathPart.split('/').pop() ?? '';
  const mappedSlug = MD_FILENAME_TO_SLUG[fileName];

  if (mappedSlug) {
    return {
      internalRoute: `/developer?tab=docs&doc=${mappedSlug}${hashPart ? `#${hashPart}` : ''}`,
    };
  }

  if (pathPart.includes('sdk/examples/express')) {
    return {
      externalUrl: 'https://github.com/AnujAcharjee/pramaan/tree/main/sdk/examples/express',
    };
  }

  if (pathPart.includes('sdk')) {
    return {
      externalUrl: 'https://github.com/AnujAcharjee/pramaan/tree/main/sdk',
    };
  }

  return { externalUrl: href };
}
