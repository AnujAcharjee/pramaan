import type { Request, Response, NextFunction } from 'express';
import streamifier from 'streamifier';
import { cloudinary } from '../../config/cloudinary.js';
import { clientService } from '../../services/client.service.js';
import { projectService } from '../../services/project.service.js';
import { accountService } from '../../services/account.service.js';
import { AppError } from '../../utils/appError.js';
import { ErrorCode } from '../../utils/errorCodes.js';
import {
  OAUTH_CLIENT_ENVIRONMENTS,
  OAUTH_CLIENT_TYPES,
  ROLES,
  type OAuthClientEnvironment,
} from '../../utils/constant.js';

export class DeveloperApiController {
  /**
   * Helper: Ensure client belongs to authenticated user
   */
  private async getOwnedClient(clientId: string, userId: string) {
    const client = await clientService.getClient(clientId);
    if (client.userId && client.userId !== userId) {
      throw new AppError('Forbidden: you do not have permission to manage this client', 403, ErrorCode.UNAUTHORIZED);
    }
    return client;
  }

  /**
   * List All Projects for Authenticated Developer
   */
  listProjects = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projects = await projectService.getProjectsForUser(req.user.id);
      res.status(200).json({ projects });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Create New Project
   */
  createProject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user.id;
      const { name, support_email, developer_email, domain } = req.body;

      if (!name || typeof name !== 'string') {
        throw new AppError('Project name is required', 400, ErrorCode.INVALID_REQUEST);
      }

      const project = await projectService.createProject({
        userId,
        name,
        supportEmail: support_email,
        developerEmail: developer_email,
        domain,
      });

      if (!req.user.roles.includes(ROLES.DEVELOPER)) {
        await accountService.update(userId, {
          roles: [...req.user.roles, ROLES.DEVELOPER],
        });
      }

      res.status(201).json({
        success: true,
        message: 'Project created successfully',
        project,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get Single Project with Clients & Branding
   */
  getProject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projectId = String(req.params.project_id);
      const project = await projectService.getProject(projectId, req.user.id);
      res.status(200).json({ project });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update Project Branding
   */
  updateProjectBranding = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projectId = String(req.params.project_id);
      const { appName, supportEmail, developerEmail, homePageUrl, privacyPolicyUrl, termsUrl, domain } =
        req.body;

      const project = await projectService.updateBranding(projectId, req.user.id, {
        appName,
        supportEmail,
        developerEmail,
        homePageUrl,
        privacyPolicyUrl,
        termsUrl,
        domain,
      });

      res.status(200).json({
        success: true,
        message: 'Project branding updated successfully',
        project,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Upload Project Branding Logo (Cloudinary)
   */
  uploadProjectLogo = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projectId = String(req.params.project_id);
      await projectService.getProject(projectId, req.user.id);

      if (!req.file) {
        throw new AppError('No image file was provided', 400, ErrorCode.INVALID_REQUEST);
      }

      const logoUrl: string = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'pramaan_project_logos' },
          (error, result) => {
            if (result) resolve(result.secure_url);
            else reject(error);
          },
        );
        streamifier.createReadStream(req.file!.buffer).pipe(stream);
      });

      const project = await projectService.updateLogo(projectId, req.user.id, logoUrl);

      res.status(200).json({
        success: true,
        message: 'Project logo uploaded successfully',
        logo: project.logo,
        project,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Remove Project Branding Logo
   */
  removeProjectLogo = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projectId = String(req.params.project_id);
      const project = await projectService.updateLogo(projectId, req.user.id, null);

      res.status(200).json({
        success: true,
        message: 'Project logo removed',
        project,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Verify Project Domain Ownership via DNS TXT
   */
  verifyProjectDomain = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projectId = String(req.params.project_id);
      const result = await projectService.verifyDomain(projectId, req.user.id);

      res.status(200).json({
        success: true,
        message: 'Project domain verified successfully',
        project: result.project,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update Project Settings
   */
  updateProjectSettings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projectId = String(req.params.project_id);
      const { name, environment, isActive } = req.body;

      const project = await projectService.updateSettings(projectId, req.user.id, {
        name,
        environment,
        isActive,
      });

      res.status(200).json({
        success: true,
        message: 'Project settings updated successfully',
        project,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Delete Project
   */
  deleteProject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projectId = String(req.params.project_id);
      await projectService.deleteProject(projectId, req.user.id);

      res.status(200).json({
        success: true,
        message: 'Project deleted permanently',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * List All Clients Registered by Authenticated Developer
   */
  listClients = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user.id;
      const clients = await clientService.getAllClientsForUser(userId);

      res.status(200).json({
        clients,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Create New OAuth Application / Client
   */
  createClient = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user.id;
      const {
        name,
        project_id,
        domain: domainInput,
        application_type,
        client_type,
        javascript_origins,
        redirect_uris,
      } = req.body;

      if (!name || typeof name !== 'string') {
        throw new AppError('Client name is required', 400, ErrorCode.INVALID_REQUEST);
      }

      const client = await clientService.createClient({
        userId,
        projectId: project_id,
        name: name.trim(),
        domain: domainInput,
        applicationType: application_type,
        clientType: client_type,
        javascriptOrigins: Array.isArray(javascript_origins) ? javascript_origins : undefined,
        redirectURIs: Array.isArray(redirect_uris) ? redirect_uris : undefined,
      });

      // Grant DEVELOPER role if not present
      if (!req.user.roles.includes(ROLES.DEVELOPER)) {
        await accountService.update(userId, {
          roles: [...req.user.roles, ROLES.DEVELOPER],
        });
      }

      res.status(201).json({
        success: true,
        message: 'Application registered successfully',
        client,
        clientSecret: client.clientSecret, // Sent on creation
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get Specific Client Details
   */
  getClient = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const clientId = String(req.params.client_id);
      const client = await this.getOwnedClient(clientId, req.user.id);

      res.status(200).json({
        client,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update Client Details (Name, Domain)
   */
  updateClient = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const clientId = String(req.params.client_id);
      const userId = req.user.id;
      const { name, domain } = req.body;

      const updated = await clientService.updateClientDetails(clientId, userId, {
        ...(name !== undefined && { name: String(name).trim() }),
        ...(domain !== undefined && { domain: String(domain).trim() }),
      });

      res.status(200).json({
        success: true,
        message: 'Client details updated successfully',
        client: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Rotate Client Secret
   */
  rotateSecret = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const clientId = String(req.params.client_id);
      await this.getOwnedClient(clientId, req.user.id);
      const { clientSecret } = await clientService.rotateClientSecret(clientId);

      res.status(200).json({
        success: true,
        clientSecret,
        message: 'Client secret rotated successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Add Redirect URI to Client
   */
  addRedirectUri = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const clientId = String(req.params.client_id);
      const { uri } = req.body;

      if (!uri || typeof uri !== 'string') {
        throw new AppError('Redirect URI is required', 400, ErrorCode.INVALID_REQUEST);
      }

      const trimmedUri = uri.trim();
      let parsedUrl: URL;
      try {
        parsedUrl = new URL(trimmedUri);
      } catch {
        throw new AppError('Invalid redirect URI format', 400, ErrorCode.INVALID_REDIRECT_URI);
      }

      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        throw new AppError('Redirect URI must use http or https protocol', 400, ErrorCode.INVALID_REDIRECT_URI);
      }
      if (parsedUrl.username || parsedUrl.password) {
        throw new AppError('Redirect URI must not include credentials', 400, ErrorCode.INVALID_REDIRECT_URI);
      }
      if (parsedUrl.hash) {
        throw new AppError('Redirect URI must not include fragments', 400, ErrorCode.INVALID_REDIRECT_URI);
      }

      const client = await this.getOwnedClient(clientId, req.user.id);
      const normalizedURI =
        client.environment === OAUTH_CLIENT_ENVIRONMENTS.PRODUCTION
          ? clientService.normalizeAndValidateURI(trimmedUri, client.environment, client.domain, client.domainStatus)
          : parsedUrl.toString();
      if (client.redirectURIs?.includes(normalizedURI)) {
        throw new AppError('Redirect URI already exists', 400, ErrorCode.INVALID_REDIRECT_URI);
      }

      const updated = await clientService.addRedirectURI({
        clientId,
        normalizedURI,
        existingRedirectURIs: client.redirectURIs || [],
      });

      res.status(200).json({
        success: true,
        message: 'Redirect URI added successfully',
        ...updated,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Remove Redirect URI from Client
   */
  removeRedirectUri = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const clientId = String(req.params.client_id);
      const { uri } = req.body;

      if (!uri || typeof uri !== 'string') {
        throw new AppError('Redirect URI is required', 400, ErrorCode.INVALID_REQUEST);
      }

      const client = await this.getOwnedClient(clientId, req.user.id);
      const updated = await clientService.deleteRedirectURI({
        clientId,
        normalizedURI: uri.trim(),
        existingRedirectURIs: client.redirectURIs || [],
      });

      res.status(200).json({
        success: true,
        message: 'Redirect URI removed successfully',
        ...updated,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Add Authorized JavaScript Origin to Client
   */
  addJavascriptOrigin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const clientId = String(req.params.client_id);
      const { origin } = req.body;

      if (!origin || typeof origin !== 'string') {
        throw new AppError('JavaScript origin is required', 400, ErrorCode.INVALID_REQUEST);
      }

      const normalizedOrigin = clientService.normalizeAndValidateOrigin(origin);
      const client = await this.getOwnedClient(clientId, req.user.id);
      const updated = await clientService.addJavaScriptOrigin({
        clientId,
        normalizedOrigin,
        existingOrigins: client.javascriptOrigins || [],
      });

      res.status(200).json({
        success: true,
        message: 'Authorized JavaScript origin added successfully',
        ...updated,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Remove Authorized JavaScript Origin from Client
   */
  removeJavascriptOrigin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const clientId = String(req.params.client_id);
      const { origin } = req.body;

      if (!origin || typeof origin !== 'string') {
        throw new AppError('JavaScript origin is required', 400, ErrorCode.INVALID_REQUEST);
      }

      const client = await this.getOwnedClient(clientId, req.user.id);
      const updated = await clientService.deleteJavaScriptOrigin({
        clientId,
        normalizedOrigin: origin.trim(),
        existingOrigins: client.javascriptOrigins || [],
      });

      res.status(200).json({
        success: true,
        message: 'Authorized JavaScript origin removed successfully',
        ...updated,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Verify Domain Ownership via DNS TXT
   */
  verifyDomain = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const clientId = String(req.params.client_id);
      const result = await clientService.verifyDomainOwnership(clientId, req.user.id);

      res.status(200).json({
        success: true,
        message: 'Domain verified successfully',
        client: result.client,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Switch Client Environment (Development <-> Production)
   */
  switchEnvironment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const clientId = String(req.params.client_id);
      const { environment } = req.body;

      const client = await this.getOwnedClient(clientId, req.user.id);
      const currentEnv = String(client.environment).toLowerCase();
      const targetEnvironment =
        environment ? (String(environment).toLowerCase() as OAuthClientEnvironment)
        : currentEnv === OAUTH_CLIENT_ENVIRONMENTS.DEVELOPMENT
        ? OAUTH_CLIENT_ENVIRONMENTS.PRODUCTION
        : OAUTH_CLIENT_ENVIRONMENTS.DEVELOPMENT;

      const { client: updatedClient, clearedRedirectsCount } = await clientService.setClientEnvironment(
        clientId,
        targetEnvironment,
      );

      res.status(200).json({
        success: true,
        message:
          targetEnvironment === OAUTH_CLIENT_ENVIRONMENTS.PRODUCTION
            ? `Switched to Production mode. ${clearedRedirectsCount} development redirect URI(s) cleared.`
            : 'Switched to Development mode.',
        client: updatedClient,
        environment: updatedClient.environment,
        clearedRedirectsCount,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Switch Client Type (Confidential <-> Public)
   */
  switchClientType = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const clientId = String(req.params.client_id);
      const userId = req.user.id;
      const { client_type } = req.body;

      const client = await this.getOwnedClient(clientId, userId);
      const targetType =
        client_type ||
        (client.clientType === OAUTH_CLIENT_TYPES.CONFIDENTIAL
          ? OAUTH_CLIENT_TYPES.PUBLIC
          : OAUTH_CLIENT_TYPES.CONFIDENTIAL);

      const { client: updatedClient, clientSecret } = await clientService.updateClientType(
        clientId,
        userId,
        targetType,
      );

      res.status(200).json({
        success: true,
        message: `Client type updated to ${targetType}.`,
        client: updatedClient,
        clientSecret,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Toggle PKCE Enforcement
   */
  togglePkce = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const clientId = String(req.params.client_id);
      const { enforcePKCE } = req.body;

      const client = await this.getOwnedClient(clientId, req.user.id);
      const targetVal = enforcePKCE !== undefined ? Boolean(enforcePKCE) : !client.enforcePKCE;

      const updated = await clientService.update(clientId, { enforcePKCE: targetVal });

      res.status(200).json({
        success: true,
        message: `PKCE enforcement ${targetVal ? 'enabled' : 'disabled'}.`,
        client: updated,
        enforcePKCE: updated.enforcePKCE,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Toggle Application Active Status (Activate / Suspend)
   */
  toggleStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const clientId = String(req.params.client_id);
      const { isActive } = req.body;

      const client = await this.getOwnedClient(clientId, req.user.id);
      const targetVal = isActive !== undefined ? Boolean(isActive) : !client.isActive;

      const updated = await clientService.update(clientId, {
        isActive: targetVal,
        revokedAt: targetVal ? null : new Date(),
      });

      res.status(200).json({
        success: true,
        message: `Application ${targetVal ? 'activated' : 'suspended'}.`,
        client: updated,
        isActive: updated.isActive,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Delete Client
   */
  deleteClient = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const clientId = String(req.params.client_id);
      await this.getOwnedClient(clientId, req.user.id);
      await clientService.delete(clientId);

      res.status(200).json({
        success: true,
        message: 'Application deleted permanently',
      });
    } catch (error) {
      next(error);
    }
  };
}

export const developerApiController = new DeveloperApiController();
