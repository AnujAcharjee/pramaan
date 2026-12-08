import { BaseController } from './base.controller.js';
import { AppError } from '../utils/appError.js';
import { ErrorCode } from '../utils/errorCodes.js';
import { OAUTH_CLIENT_ENVIRONMENTS, OAUTH_CLIENT_TYPES, ROLES } from '../utils/constant.js';
import { ENV } from '../config/env.js';
import { SERVER_URL } from '../utils/constant.js';
import type { Request, Response } from 'express';
import type { ClientService } from '../services/client.service.js';
import type { AccountService } from '../services/account.service.js';
import { OAuthClientEnvironment } from '../../generated/prisma/index.js';
import { ClientZSchema } from '../validators/client.validators.js';
import { cloudinary } from '../config/cloudinary.js';
import streamifier from 'streamifier';

export class ClientController extends BaseController {
  constructor(
    private clientService: ClientService,
    private accountService: AccountService,
  ) {
    super();
  }

  private getString(value: unknown): string | undefined {
    if (typeof value === 'string') return value;
    if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
    return undefined;
  }

  private validateRedirectUriInput(uri: string): string {
    const trimmed = uri.trim();
    if (!trimmed) {
      throw new AppError('Redirect URI is required', 400, ErrorCode.INVALID_REDIRECT_URI);
    }
    if (/\s/.test(trimmed)) {
      throw new AppError('Invalid redirect URI format', 400, ErrorCode.INVALID_REDIRECT_URI);
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      throw new AppError('Invalid redirect URI format', 400, ErrorCode.INVALID_REDIRECT_URI);
    }
    return trimmed;
  }

  // ---------------- ADD CLIENT ----------------

  private buildAddClientViewData(req: Request) {
    return {
      title: 'Add Client',
      robots: 'noindex, nofollow',
      user: (req as Request & { user?: unknown }).user || null,
      formData: {
        name: typeof req.body?.name === 'string' ? req.body.name : '',
        has_domain: typeof req.body?.has_domain === 'string' ? req.body.has_domain : 'yes',
        domain:
          typeof req.body?.domain === 'string' ? req.body.domain
          : typeof req.body?.slug === 'string' ? req.body.slug
          : '',
        client_type: typeof req.body?.client_type === 'string' ? req.body.client_type : 'CONFIDENTIAL',
      },
      success: typeof req.query.success === 'string' ? req.query.success : null,
      error: typeof req.query.error === 'string' ? req.query.error : null,
    };
  }

  renderDeveloperDashboard = this.handleViewRequest(async (req, res) => {
    const userId = req.user.id;
    const user = await this.accountService.get(userId);
    const clients = await this.clientService.getAllClientsForUser(userId);

    res.render('pages/app/developer', {
      title: 'Developer Console',
      robots: 'noindex, nofollow',
      serverUrl: 'https://pramaan.anujacharjee.com',
      user,
      clients,
      error: typeof req.query.error === 'string' ? req.query.error : undefined,
      success: typeof req.query.success === 'string' ? req.query.success : undefined,
    });
  });

  renderAddClient = this.handleViewRequest(async (req, res) => {
    const user = req.user?.id ? await this.accountService.get(req.user.id) : null;
    res.render('pages/app/create-client', {
      ...this.buildAddClientViewData(req),
      user,
    });
  });

  addClient = this.handleViewRequest(
    async (req, res) => {
      const name = this.getString(req.body?.name);
      const domainInput = this.getString(req.body?.domain) || this.getString(req.body?.slug) || 'localhost';
      const client_type = req.body?.client_type || OAUTH_CLIENT_TYPES.CONFIDENTIAL;

      if (!name) {
        throw new AppError('Client name is required', 400, ErrorCode.INVALID_REQUEST);
      }

      const domain = this.clientService.normalizeAndValidateDomain(domainInput, true);

      const data = await this.clientService.createClient({
        userId: req.user.id,
        name,
        domain,
        clientType: client_type,
        environment: OAUTH_CLIENT_ENVIRONMENTS.DEVELOPMENT,
      });

      // flash secret
      res.cookie('__flash_client_secret', data.clientSecret, {
        httpOnly: true,
        secure: ENV.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 60 * 1000,
      });

      if (!req.user.roles.includes(ROLES.DEVELOPER)) {
        await this.accountService.update(req.user.id, {
          roles: [...req.user.roles, ROLES.DEVELOPER],
        });
      }

      return res.redirect(303, `/client/${data.id}`);
    },
    'pages/app/create-client',
    (req) => this.buildAddClientViewData(req),
    ClientZSchema.addClientSchema,
  );

  // ---------------- DASHBOARD ----------------

  private async buildClientDashboardViewData(req: Request, res: Response) {
    const clientId = this.getString(req.params.client_id);
    if (!clientId) {
      throw new AppError('clientId missing', 500, ErrorCode.INTERNAL_SERVER_ERROR, false);
    }
    const client = await this.clientService.getClient(clientId);
    const user = req.user?.id ? await this.accountService.get(req.user.id) : null;

    // flash secret injection
    const clientSecret = req.cookies?.__flash_client_secret;
    res.clearCookie('__flash_client_secret');

    return {
      title: `${client.name} - Client Dashboard`,
      robots: 'noindex, nofollow',
      serverUrl: SERVER_URL,
      user,
      client: {
        ...client,
        client_secret: clientSecret,
      },
      dnsInfo: this.clientService.getVerificationDnsHost(client.domain),
      createdAtFormatted: new Date(client.createdAt).toLocaleDateString(),
      updatedAtFormatted: new Date(client.updatedAt).toLocaleDateString(),
      revokedAtFormatted: client.revokedAt ? new Date(client.revokedAt).toLocaleDateString() : null,
      error: typeof req.query.error === 'string' ? req.query.error : undefined,
      success: typeof req.query.success === 'string' ? req.query.success : undefined,
      warning: typeof req.query.warning === 'string' ? req.query.warning : undefined,
      edit: req.query.edit === 'true' || req.query.action === 'edit',
      target: typeof req.query.target === 'string' ? req.query.target : undefined,
    };
  }

  renderClientDashboard = this.handleViewRequest(async (req, res) => {
    const viewData = await this.buildClientDashboardViewData(req, res);

    res.render('pages/app/client', {
      ...viewData,
    });
  });

  // -------------------- MANAGE REDIRECT URIS -------------------

  manageRedirects = this.handleViewRequest(async (req, res) => {
    const client_id = this.getString(req.params.client_id);
    const action = this.getString(req.body?.action);
    const redirect_uri = this.getString(req.body?.redirect_uri);

    if (!client_id || !action || !redirect_uri) {
      throw new AppError('Invalid request', 400, ErrorCode.INVALID_REQUEST);
    }

    try {
      if (!['add', 'del'].includes(action)) {
        throw new AppError('Invalid action', 400, ErrorCode.INVALID_REQUEST);
      }

      const client = await this.clientService.getClient(client_id);

      const sanitizedRedirectUri = this.validateRedirectUriInput(redirect_uri);
      const normalizedURI = this.clientService.normalizeAndValidateURI(
        sanitizedRedirectUri,
        client.environment,
        client.domain,
        client.domainStatus,
      );

      const exists = client.redirectURIs.includes(normalizedURI);

      if (action === 'add') {
        if (exists) {
          throw new AppError('Redirect URI already exists', 400, ErrorCode.INVALID_REDIRECT_URI);
        }

        await this.clientService.addRedirectURI({
          clientId: client_id,
          normalizedURI,
          existingRedirectURIs: client.redirectURIs,
        });
      } else {
        if (!exists) {
          throw new AppError('Redirect URI does not exist', 400, ErrorCode.INVALID_REDIRECT_URI);
        }

        await this.clientService.deleteRedirectURI({
          clientId: client_id,
          normalizedURI,
          existingRedirectURIs: client.redirectURIs,
        });
      }
    } catch (error) {
      if (error instanceof AppError) {
        return res.redirect(303, `/client/${client_id}?error=${encodeURIComponent(error.message)}`);
      }
      throw error;
    }

    const successMessage =
      action === 'add' ? 'Redirect URI added successfully' : 'Redirect URI removed successfully';
    return res.redirect(303, `/client/${client_id}?success=${encodeURIComponent(successMessage)}`);
  });

  // ---------------- ROTATE SECRET ----------------

  rotateClientSecret = this.handleViewRequest(async (req, res) => {
    const client_id = this.getString(req.body?.client_id);

    if (!client_id) {
      throw new AppError('Client ID is required', 400, ErrorCode.INVALID_REQUEST);
    }

    const data = await this.clientService.rotateClientSecret(client_id);

    res.cookie('__flash_client_secret', data.clientSecret, {
      httpOnly: true,
      secure: ENV.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 1000,
    });

    return res.redirect(
      303,
      `/client/${client_id}?success=${encodeURIComponent('Client secret rotated successfully')}`,
    );
  });

  // ---------------- UPDATE SETTINGS (NAME / DOMAIN) ----------------

  updateClientSettings = this.handleViewRequest(async (req, res) => {
    const client_id = this.getString(req.params.client_id);
    const name = this.getString(req.body?.name);
    const domain = this.getString(req.body?.domain);

    if (!client_id) {
      throw new AppError('Client ID is required', 400, ErrorCode.INVALID_REQUEST);
    }

    try {
      if (!name || !name.trim()) {
        throw new AppError('Client name cannot be empty', 400, ErrorCode.INVALID_INPUT);
      }
      if (!domain || !domain.trim()) {
        throw new AppError('Domain cannot be empty', 400, ErrorCode.INVALID_DOMAIN);
      }

      await this.clientService.updateClientDetails(client_id, req.user.id, {
        name: name.trim(),
        domain: domain.trim(),
      });

      return res.redirect(
        303,
        `/client/${client_id}?success=${encodeURIComponent('Client settings updated successfully')}`,
      );
    } catch (error) {
      if (error instanceof AppError) {
        return res.redirect(303, `/client/${client_id}?error=${encodeURIComponent(error.message)}`);
      }
      throw error;
    }
  });

  // ---------------- UPDATE CLIENT AVATAR ----------------

  updateClientAvatar = this.handleViewRequest(async (req, res) => {
    const client_id = this.getString(req.params.client_id);
    const action = this.getString(req.body?.action);

    if (!client_id) {
      throw new AppError('Client ID is required', 400, ErrorCode.INVALID_REQUEST);
    }

    // Check if removing avatar
    if (action === 'remove' || req.body?.remove_avatar === 'true') {
      await this.clientService.updateClientAvatar(client_id, req.user.id, null);
      return res.redirect(
        303,
        `/client/${client_id}?success=${encodeURIComponent('Client logo removed successfully')}`,
      );
    }

    if (!req.file) {
      return res.redirect(
        303,
        `/client/${client_id}?error=${encodeURIComponent('No image file was provided')}`,
      );
    }

    try {
      // Upload image to Cloudinary using streamifier
      const avatarUrl: string = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'pramaan_client_avatars' },
          (error, result) => {
            if (result) resolve(result.secure_url);
            else reject(error);
          },
        );
        streamifier.createReadStream(req.file!.buffer).pipe(stream);
      });

      await this.clientService.updateClientAvatar(client_id, req.user.id, avatarUrl);

      return res.redirect(
        303,
        `/client/${client_id}?success=${encodeURIComponent('Client logo updated successfully')}`,
      );
    } catch (error: unknown) {
      console.error('Cloudinary upload error details for client avatar:', error);
      return res.redirect(
        303,
        `/client/${client_id}?error=${encodeURIComponent(
          'Logo upload failed. Please check Cloudinary configuration.',
        )}`,
      );
    }
  });

  // ---------------- VERIFY DOMAIN OWNERSHIP (DNS TXT) ----------------

  verifyDomain = this.handleViewRequest(async (req, res) => {
    const client_id = this.getString(req.params.client_id);

    if (!client_id) {
      throw new AppError('Client ID is required', 400, ErrorCode.INVALID_REQUEST);
    }

    try {
      const result = await this.clientService.verifyDomainOwnership(client_id, req.user.id);
      return res.redirect(
        303,
        `/client/${client_id}?success=${encodeURIComponent(
          `Domain "${result.domain}" verified successfully! You can now use it for callbacks and switch to production mode.`,
        )}`,
      );
    } catch (error) {
      if (error instanceof AppError) {
        return res.redirect(303, `/client/${client_id}?error=${encodeURIComponent(error.message)}`);
      }
      throw error;
    }
  });

  // ---------------- UPDATE CLIENT TYPE ----------------

  updateClientType = this.handleViewRequest(async (req, res) => {
    const client_id = this.getString(req.params.client_id);
    const client_type = req.body?.client_type;

    if (!client_id || !client_type) {
      throw new AppError('Client type is required', 400, ErrorCode.INVALID_REQUEST);
    }

    try {
      const { clientSecret } = await this.clientService.updateClientType(client_id, req.user.id, client_type);

      if (clientSecret) {
        res.cookie('__flash_client_secret', clientSecret, {
          httpOnly: true,
          secure: ENV.NODE_ENV === 'production',
          sameSite: 'strict',
          maxAge: 60 * 1000,
        });
      }

      return res.redirect(
        303,
        `/client/${client_id}?success=${encodeURIComponent(`Client type updated to ${client_type}`)}`,
      );
    } catch (error) {
      if (error instanceof AppError) {
        return res.redirect(303, `/client/${client_id}?error=${encodeURIComponent(error.message)}`);
      }
      throw error;
    }
  });

  // ---------------- UPDATE ENVIRONMENT ----------------

  updateClientEnvironment = this.handleViewRequest(async (req, res) => {
    const client_id = this.getString(req.params.client_id);
    const environment = this.getString(req.body?.environment);

    if (!client_id) {
      throw new AppError('Environment is required', 400, ErrorCode.INVALID_REQUEST);
    }

    try {
      const client = await this.clientService.getClient(client_id);
      const targetEnvironment =
        (
          environment &&
          Object.values(OAUTH_CLIENT_ENVIRONMENTS).includes(
            environment as (typeof OAUTH_CLIENT_ENVIRONMENTS)[keyof typeof OAUTH_CLIENT_ENVIRONMENTS],
          )
        ) ?
          environment
        : client.environment === OAUTH_CLIENT_ENVIRONMENTS.DEVELOPMENT ? OAUTH_CLIENT_ENVIRONMENTS.PRODUCTION
        : OAUTH_CLIENT_ENVIRONMENTS.DEVELOPMENT;

      const { clearedRedirectsCount } = await this.clientService.setClientEnvironment(
        client_id,
        targetEnvironment as OAuthClientEnvironment,
      );

      if (targetEnvironment === OAUTH_CLIENT_ENVIRONMENTS.PRODUCTION) {
        return res.redirect(
          303,
          `/client/${client_id}?warning=${encodeURIComponent(
            `Switched to Production mode. All ${clearedRedirectsCount} previously saved redirect URI(s) have been deleted. Please register your HTTP or HTTPS redirect URI(s) matching "${client.domain}".`,
          )}`,
        );
      }

      return res.redirect(
        303,
        `/client/${client_id}?success=${encodeURIComponent(
          `Client environment switched to ${targetEnvironment}`,
        )}`,
      );
    } catch (error) {
      if (error instanceof AppError) {
        return res.redirect(303, `/client/${client_id}?error=${encodeURIComponent(error.message)}`);
      }
      throw error;
    }
  });

  deactivate = this.handleViewRequest(async (req, res) => {
    const clientId = this.getString(req.params.client_id);
    if (!clientId) {
      throw new AppError('clientId missing', 400, ErrorCode.INVALID_REQUEST);
    }

    await this.clientService.update(clientId, {
      isActive: false,
      revokedAt: new Date(),
    });

    return res.redirect(
      303,
      `/client/${clientId}?success=${encodeURIComponent('Client deactivated successfully')}`,
    );
  });

  activate = this.handleViewRequest(async (req, res) => {
    const clientId = this.getString(req.params.client_id);
    if (!clientId) {
      throw new AppError('clientId missing', 400, ErrorCode.INVALID_REQUEST);
    }

    await this.clientService.activate(clientId);

    return res.redirect(
      303,
      `/client/${clientId}?success=${encodeURIComponent('Client activated successfully')}`,
    );
  });

  delete = this.handleViewRequest(async (req, res) => {
    const clientId = this.getString(req.params.client_id);
    if (!clientId) {
      throw new AppError('clientId missing', 400, ErrorCode.INVALID_REQUEST);
    }

    await this.clientService.delete(clientId);

    return res.redirect(303, `/account?success=${encodeURIComponent('Client deleted permanently')}`);
  });

  private async buildClientConfirmationViewData(req: Request) {
    const clientId = this.getString(req.params.client_id);
    const action = this.getString(req.params.action);

    if (!clientId || !action) {
      throw new AppError('Invalid request', 400, ErrorCode.INVALID_REQUEST);
    }

    const allowedActions = new Set(['delete', 'activate', 'deactivate', 'environment']);
    if (!allowedActions.has(action)) {
      throw new AppError('Invalid action', 400, ErrorCode.INVALID_REQUEST);
    }

    if (action === 'environment') {
      const client = await this.clientService.getClient(clientId);
      const requestedEnvironment = this.getString(req.query.environment);
      let targetEnvironment = requestedEnvironment;

      if (!targetEnvironment) {
        targetEnvironment =
          client.environment === OAUTH_CLIENT_ENVIRONMENTS.DEVELOPMENT ?
            OAUTH_CLIENT_ENVIRONMENTS.PRODUCTION
          : OAUTH_CLIENT_ENVIRONMENTS.DEVELOPMENT;
      } else if (
        !Object.values(OAUTH_CLIENT_ENVIRONMENTS).includes(
          targetEnvironment as (typeof OAUTH_CLIENT_ENVIRONMENTS)[keyof typeof OAUTH_CLIENT_ENVIRONMENTS],
        )
      ) {
        throw new AppError('Invalid environment', 400, ErrorCode.INVALID_REQUEST);
      }
      if (targetEnvironment === OAUTH_CLIENT_ENVIRONMENTS.PRODUCTION) {
        if (this.clientService.isVercelDomain(client.domain)) {
          throw new AppError(
            'Cannot switch to production: Vercel domains (*.vercel.app) are only permitted in development mode. Please configure and verify a custom domain for production.',
            400,
            ErrorCode.INVALID_REQUEST,
          );
        }
        if (client.domainStatus !== 'VERIFIED') {
          throw new AppError(
            `Cannot switch to production: domain "${client.domain}" must be verified via DNS TXT record first.`,
            400,
            ErrorCode.INVALID_REQUEST,
          );
        }
      }

      let httpRedirectCount = 0;
      let httpsRedirectCount = 0;

      for (const uri of client.redirectURIs) {
        try {
          const protocol = new URL(uri).protocol;
          if (protocol === 'http:') httpRedirectCount += 1;
          if (protocol === 'https:') httpsRedirectCount += 1;
        } catch {
          // ignore invalid entries
        }
      }

      return {
        title: 'Confirm Client Action',
        robots: 'noindex, nofollow',
        clientId,
        action,
        name: client.name,
        domain: client.domain,
        redirectCount: client.redirectURIs.length,
        currentEnvironment: client.environment,
        targetEnvironment,
        httpRedirectCount,
        httpsRedirectCount,
      };
    }

    return {
      title: 'Confirm Client Action',
      robots: 'noindex, nofollow',
      clientId,
      action,
      name: typeof req.query.name === 'string' ? req.query.name : undefined,
    };
  }

  renderClientConfirmation = this.handleViewRequest(async (req, res) => {
    try {
      const viewData = await this.buildClientConfirmationViewData(req);
      res.render('pages/app/confirm-client', viewData);
    } catch (error) {
      const clientId = this.getString(req.params.client_id);
      if (error instanceof AppError && clientId) {
        return res.redirect(303, `/client/${clientId}?error=${encodeURIComponent(error.message)}`);
      }
      throw error;
    }
  });
}
