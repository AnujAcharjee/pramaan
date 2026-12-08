import type { Request, Response, NextFunction } from 'express';
import type { OAuthService, AuthorizationCacheType } from '../services/oauth.service.js';
import type { AccountService } from '../services/account.service.js';
import { BaseController } from './base.controller.js';
import { AppError } from '../utils/appError.js';
import { ErrorCode } from '../utils/errorCodes.js';
import { ClientService } from '../services/client.service.js';

/**
 * AUTHORIZE (GET) :
 *  1. validate & cache the req
 *  2. consent: true -> generate code -> redirect(redirect_uri)
 *  3. consent: false -> redirect(renderConsent page route + request_id)
 *
 * ISSUE TOKENS:
 *  1. get OIDC & Access tokens
 */

export class OAuthController extends BaseController {
  constructor(
    private oauthService: OAuthService,
    private accountService: AccountService,
    private clientService: ClientService,
  ) {
    super();
  }

  // ---------------- AUTHORIZE ----------------

  authorize = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user.id;
      const requestId = req.requestId;

      let redirectURL = await this.oauthService.authorize(requestId, userId);

      // In decoupled SPA architecture, redirect relative paths (e.g. /oauth/consent) to Frontend
      if (redirectURL.startsWith('/')) {
        const frontendUrl = (process.env.FRONTEND_URL || 'https://pramaan.anujacharjee.com').replace(/\/+$/, '');
        redirectURL = `${frontendUrl}${redirectURL}`;
      }

      return res.redirect(303, redirectURL);
    } catch (error) {
      next(error);
    }
  };

  // ---------------- CONSENT ----------------

  renderConsentPage = this.handleViewRequest(async (req: Request, res: Response) => {
    const requestId = req.query.request_id as string;
    const authReq = await this.oauthService.getAuthorizationRequest(requestId);
    const client = await this.clientService.getClient(authReq.clientId);
    const branding = await this.clientService.getConsentBranding(client);

    const user = req.user?.id ? await this.accountService.get(req.user.id) : null;

    res.render('pages/oauth/consent', {
      title: `Authorize ${branding.name}`,
      robots: 'noindex, nofollow',
      requestId: authReq.id,
      clientId: authReq.clientId,
      clientName: branding.name,
      clientDomain: client.domain,
      clientEnvironment: client.environment,
      clientAvatar: branding.avatar,
      domainStatus: client.domainStatus,
      redirectUri: authReq.redirectUri,
      scopes: authReq.scopes,
      user,
      client: { ...client, ...branding },
    });
  });

  consent = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { request_id, decision } = req.body;
      const effectiveDecision = Array.isArray(decision) ? decision[0] : decision;
      const userId = req.user.id;

      const authReq = (await this.oauthService.getAuthorizationRequest(request_id)) as AuthorizationCacheType;
      if (!authReq) {
        throw new AppError('Authorization request not found', 404, ErrorCode.NOT_FOUND, false);
      }

      // DENY
      if (effectiveDecision === 'deny') {
        const redirectURL = new URL(authReq.redirectUri);
        redirectURL.searchParams.set('error', 'access_denied');
        redirectURL.searchParams.set('error_description', 'The resource owner denied the request');
        if (authReq.state) redirectURL.searchParams.set('state', authReq.state);

        return res.redirect(303, redirectURL.toString());
      }

      // APPROVE
      if (effectiveDecision === 'approve') {
        await this.oauthService.storeConsent(userId, authReq.clientId, authReq.scopes);

        const authCode = await this.oauthService.issueAuthorizationCode(authReq, userId);

        const redirectURL = new URL(authReq.redirectUri);
        redirectURL.searchParams.set('code', authCode);
        if (authReq.state) redirectURL.searchParams.set('state', authReq.state);

        return res.redirect(303, redirectURL.toString());
      }

      throw new AppError('Invalid decision', 400, ErrorCode.INVALID_INPUT);
    } catch (error) {
      next(error);
    }
  };

  // ---------------- TOKEN (RFC 6749) ----------------

  issueTokens = async (req: Request, res: Response, next: NextFunction) => {
    try {
      let clientId = req.body?.client_id;
      let clientSecret = req.body?.client_secret;

      // Support HTTP Basic Authentication header per RFC 6749 Section 2.3.1
      const authHeader = req.headers.authorization;
      if (authHeader?.startsWith('Basic ')) {
        const decoded = Buffer.from(authHeader.slice(6), 'base64').toString('utf8');
        const [id, secret] = decoded.split(':');
        if (id) clientId = id;
        if (secret) clientSecret = secret;
      }

      const tokens = await this.oauthService.issueTokens({
        grantType: req.body?.grant_type,
        code: req.body?.code,
        codeVerifier: req.body?.code_verifier,
        clientId,
        clientSecret,
      });

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Pragma', 'no-cache');
      return res.status(200).json(tokens);
    } catch (error) {
      next(error);
    }
  };

  // ---------------- OIDC USERINFO ----------------

  userinfo = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId, scopes } = req.client;
      const claims = await this.oauthService.getUserInfoClaims(userId, scopes);

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store, no-cache, max-age=0, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      return res.status(200).json(claims);
    } catch (error) {
      next(error);
    }
  };
}
