import crypto from 'node:crypto';
import prisma from '../config/database.js';
import { logger } from '../config/logger.js';
import { AppError } from '../utils/appError.js';
import { ErrorCode } from '../utils/errorCodes.js';
import { OAUTH_CLIENT_ENVIRONMENTS, type OAuthClientEnvironment } from '../utils/constant.js';
import { clientService } from './client.service.js';
import { dnsService, DnsService, type IDnsResolver } from './dns.service.js';

export interface ProjectBrandingInput {
  appName?: string;
  supportEmail?: string | null;
  developerEmail?: string | null;
  homePageUrl?: string | null;
  privacyPolicyUrl?: string | null;
  termsUrl?: string | null;
  domain?: string;
}

export interface ProjectSettingsInput {
  name?: string;
  environment?: OAuthClientEnvironment;
  isActive?: boolean;
}

export class ProjectService {
  constructor(private readonly dns: DnsService = dnsService) {}

  async createProject(input: {
    userId: string;
    name: string;
    supportEmail?: string;
    developerEmail?: string;
    domain?: string;
  }) {
    const trimmedName = input.name.trim();
    if (!trimmedName || trimmedName.length < 2) {
      throw new AppError('Project name must be at least 2 characters', 400, ErrorCode.INVALID_INPUT);
    }

    const existing = await prisma.project.findMany({
      where: { userId: input.userId },
      select: { name: true },
    });

    if (existing.some((p) => p.name.trim().toLowerCase() === trimmedName.toLowerCase())) {
      throw new AppError('A project with this name already exists', 409, ErrorCode.ALREADY_EXISTS);
    }

    const normalizedDomain = input.domain
      ? clientService.normalizeAndValidateDomain(input.domain, true)
      : 'localhost';
    const domainVerificationToken = crypto.randomBytes(32).toString('hex');

    const owner = await prisma.user.findUnique({
      where: { id: input.userId },
      select: { email: true, isEmailVerified: true },
    });

    const defaultSupportEmail =
      input.supportEmail?.trim() || (owner?.isEmailVerified ? owner.email : owner?.email || null);

    return prisma.project.create({
      data: {
        userId: input.userId,
        name: trimmedName,
        appName: trimmedName,
        supportEmail: defaultSupportEmail,
        developerEmail: input.developerEmail?.trim() || owner?.email || null,
        domain: normalizedDomain,
        domainStatus: 'PENDING',
        domainVerificationToken,
        domainVerificationMethod: 'DNS_TXT',
        environment: OAUTH_CLIENT_ENVIRONMENTS.DEVELOPMENT,
        isActive: true,
      },
      include: {
        clients: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            name: true,
            applicationType: true,
            clientType: true,
            environment: true,
            javascriptOrigins: true,
            redirectURIs: true,
            enforcePKCE: true,
            isActive: true,
            createdAt: true,
          },
        },
      },
    });
  }

  async getProjectsForUser(userId: string) {
    return prisma.project.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { clients: true },
        },
        clients: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            name: true,
            applicationType: true,
            clientType: true,
            environment: true,
            javascriptOrigins: true,
            redirectURIs: true,
            enforcePKCE: true,
            isActive: true,
            createdAt: true,
          },
        },
      },
    });
  }

  async getProject(projectId: string, userId: string) {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        clients: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            userId: true,
            projectId: true,
            name: true,
            domain: true,
            avatar: true,
            applicationType: true,
            clientType: true,
            environment: true,
            domainStatus: true,
            enforcePKCE: true,
            javascriptOrigins: true,
            redirectURIs: true,
            isActive: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
    });

    if (!project || project.userId !== userId) {
      throw new AppError('Project not found', 404, ErrorCode.NOT_FOUND);
    }

    if (!project.domainVerificationToken) {
      const token = crypto.randomBytes(32).toString('hex');
      await prisma.project.update({
        where: { id: projectId },
        data: { domainVerificationToken: token },
      });
      project.domainVerificationToken = token;
    }

    return project;
  }

  async updateBranding(projectId: string, userId: string, input: ProjectBrandingInput) {
    const existing = await this.getProject(projectId, userId);

    const data: Record<string, unknown> = {};

    if (input.appName !== undefined) {
      const trimmed = input.appName.trim();
      if (!trimmed) {
        throw new AppError('App name cannot be empty', 400, ErrorCode.INVALID_INPUT);
      }
      data.appName = trimmed;
    }
    if (input.supportEmail !== undefined) {
      const trimmedEmail = input.supportEmail?.trim().toLowerCase() || null;
      if (trimmedEmail) {
        const owner = await prisma.user.findUnique({
          where: { id: userId },
          select: { email: true, isEmailVerified: true },
        });
        if (!owner || trimmedEmail !== owner.email.toLowerCase()) {
          throw new AppError(
            'User support email must be a verified email address on your account',
            400,
            ErrorCode.INVALID_INPUT,
          );
        }
        if (!owner.isEmailVerified) {
          throw new AppError(
            'Please verify your account email before selecting it as the user support email',
            400,
            ErrorCode.INVALID_INPUT,
          );
        }
      }
      data.supportEmail = trimmedEmail;
    }
    if (input.developerEmail !== undefined) {
      data.developerEmail = input.developerEmail?.trim() || null;
    }
    if (input.homePageUrl !== undefined) {
      data.homePageUrl = input.homePageUrl?.trim() || null;
    }
    if (input.privacyPolicyUrl !== undefined) {
      data.privacyPolicyUrl = input.privacyPolicyUrl?.trim() || null;
    }
    if (input.termsUrl !== undefined) {
      data.termsUrl = input.termsUrl?.trim() || null;
    }

    if (input.domain !== undefined) {
      const normalizedDomain = clientService.normalizeAndValidateDomain(input.domain, true);
      if (normalizedDomain !== existing.domain.toLowerCase()) {
        data.domain = normalizedDomain;
        data.domainStatus = 'PENDING';
        data.domainVerificationToken = crypto.randomBytes(32).toString('hex');
        data.domainVerifiedAt = null;
      }
    }

    if (Object.keys(data).length === 0) {
      return existing;
    }

    return prisma.project.update({
      where: { id: projectId },
      data,
      include: {
        clients: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            name: true,
            applicationType: true,
            clientType: true,
            environment: true,
            javascriptOrigins: true,
            redirectURIs: true,
            enforcePKCE: true,
            isActive: true,
            createdAt: true,
          },
        },
      },
    });
  }

  async updateLogo(projectId: string, userId: string, logoUrl: string | null) {
    await this.getProject(projectId, userId);
    return prisma.project.update({
      where: { id: projectId },
      data: { logo: logoUrl },
    });
  }

  async verifyDomain(projectId: string, userId: string, resolverOverride?: IDnsResolver) {
    const project = await this.getProject(projectId, userId);

    if (project.domainStatus === 'VERIFIED') {
      return { project, domain: project.domain };
    }

    if (project.domain === 'localhost') {
      throw new AppError(
        'Localhost cannot be verified via DNS TXT record. Please configure a registered domain name in Branding before verifying.',
        400,
        ErrorCode.INVALID_REQUEST,
      );
    }

    const token = project.domainVerificationToken!;
    const expectedValue = `pramaan-verification=${token}`;
    const lookupHost = `_pramaan-verification.${project.domain}`;

    let records: string[] = [];
    try {
      records = await this.dns.resolveTxt(lookupHost, { resolver: resolverOverride });
    } catch (err: unknown) {
      if (this.dns.isRecordNotFoundError(err)) {
        throw new AppError('Verification TXT record not found.', 400, ErrorCode.INVALID_REQUEST);
      }

      const dnsErr = err as { code?: string; message?: string; name?: string };
      logger.error('DNS infrastructure failure during project domain verification', {
        projectId,
        domain: project.domain,
        lookupHost,
        code: dnsErr?.code || dnsErr?.name,
        error: dnsErr?.message,
      });

      throw new AppError(
        'DNS resolution failed. Please try again later.',
        503,
        ErrorCode.SERVICE_UNAVAILABLE,
      );
    }

    if (!records.some((val) => val === expectedValue)) {
      throw new AppError('Verification TXT record not found.', 400, ErrorCode.INVALID_REQUEST);
    }

    const updated = await prisma.project.update({
      where: { id: projectId },
      data: {
        domainStatus: 'VERIFIED',
        domainVerifiedAt: new Date(),
      },
    });

    return { project: updated, domain: project.domain };
  }

  async updateSettings(projectId: string, userId: string, input: ProjectSettingsInput) {
    const existing = await this.getProject(projectId, userId);
    const data: Record<string, unknown> = {};

    if (input.name !== undefined) {
      const trimmed = input.name.trim();
      if (!trimmed || trimmed.length < 2) {
        throw new AppError('Project name must be at least 2 characters', 400, ErrorCode.INVALID_INPUT);
      }
      if (trimmed.toLowerCase() !== existing.name.toLowerCase()) {
        const siblings = await prisma.project.findMany({
          where: { userId },
          select: { id: true, name: true },
        });
        if (siblings.some((p) => p.id !== projectId && p.name.trim().toLowerCase() === trimmed.toLowerCase())) {
          throw new AppError('A project with this name already exists', 409, ErrorCode.ALREADY_EXISTS);
        }
      }
      data.name = trimmed;
    }

    if (input.environment !== undefined) {
      data.environment = input.environment;
    }
    if (input.isActive !== undefined) {
      data.isActive = input.isActive;
    }

    return prisma.project.update({
      where: { id: projectId },
      data,
    });
  }

  async deleteProject(projectId: string, userId: string) {
    await this.getProject(projectId, userId);
    await prisma.project.delete({ where: { id: projectId } });
  }
}

export const projectService = new ProjectService();
