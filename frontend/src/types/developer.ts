export type OAuthApplicationType =
  | 'WEB'
  | 'ANDROID'
  | 'IOS'
  | 'CHROME_EXTENSION'
  | 'DESKTOP'
  | 'TV_LIMITED_INPUT';

export interface ApplicationTypeOption {
  value: OAuthApplicationType;
  label: string;
  description: string;
  defaultClientType: 'CONFIDENTIAL' | 'PUBLIC';
  supportsJsOrigins: boolean;
  supportsRedirectUris: boolean;
  defaultName: string;
}

export const APPLICATION_TYPE_OPTIONS: ApplicationTypeOption[] = [
  {
    value: 'WEB',
    label: 'Web application',
    description: 'Server-side web apps, Next.js, Express, or browser SPAs',
    defaultClientType: 'CONFIDENTIAL',
    supportsJsOrigins: true,
    supportsRedirectUris: true,
    defaultName: 'Web client 1',
  },
  {
    value: 'ANDROID',
    label: 'Android',
    description: 'Native Android mobile applications using AppAuth / PKCE',
    defaultClientType: 'PUBLIC',
    supportsJsOrigins: false,
    supportsRedirectUris: true,
    defaultName: 'Android client 1',
  },
  {
    value: 'IOS',
    label: 'iOS',
    description: 'Native iOS / iPadOS applications using ASWebAuthenticationSession',
    defaultClientType: 'PUBLIC',
    supportsJsOrigins: false,
    supportsRedirectUris: true,
    defaultName: 'iOS client 1',
  },
  {
    value: 'CHROME_EXTENSION',
    label: 'Chrome Extension',
    description: 'Browser extensions using chrome.identity.launchWebAuthFlow',
    defaultClientType: 'PUBLIC',
    supportsJsOrigins: false,
    supportsRedirectUris: true,
    defaultName: 'Chrome extension 1',
  },
  {
    value: 'DESKTOP',
    label: 'Desktop app',
    description: 'Electron, Tauri, or native desktop CLI/GUI applications',
    defaultClientType: 'PUBLIC',
    supportsJsOrigins: false,
    supportsRedirectUris: true,
    defaultName: 'Desktop client 1',
  },
  {
    value: 'TV_LIMITED_INPUT',
    label: 'TVs and Limited Input devices',
    description: 'Smart TVs, IoT devices, and set-top boxes',
    defaultClientType: 'PUBLIC',
    supportsJsOrigins: false,
    supportsRedirectUris: true,
    defaultName: 'TV client 1',
  },
];

export function getApplicationTypeLabel(type?: OAuthApplicationType): string {
  return (
    APPLICATION_TYPE_OPTIONS.find((opt) => opt.value === type)?.label || 'Web application'
  );
}

export interface ProjectClient {
  id: string;
  userId?: string;
  projectId?: string | null;
  name: string;
  domain?: string;
  avatar?: string | null;
  applicationType?: OAuthApplicationType;
  clientType: 'CONFIDENTIAL' | 'PUBLIC';
  environment: 'development' | 'production' | 'DEVELOPMENT' | 'PRODUCTION';
  domainStatus?: 'PENDING' | 'VERIFIED' | 'UNVERIFIED';
  enforcePKCE?: boolean;
  javascriptOrigins?: string[];
  redirectURIs?: string[];
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  appName?: string | null;
  supportEmail?: string | null;
  developerEmail?: string | null;
  logo?: string | null;
  homePageUrl?: string | null;
  privacyPolicyUrl?: string | null;
  termsUrl?: string | null;
  domain: string;
  domainStatus: 'PENDING' | 'VERIFIED';
  domainVerificationToken?: string | null;
  domainVerificationMethod?: string;
  domainVerifiedAt?: string | null;
  environment: 'development' | 'production';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  clients?: ProjectClient[];
  _count?: { clients: number };
}
