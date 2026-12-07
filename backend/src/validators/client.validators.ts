import { z } from 'zod';
import {
  OAUTH_CLIENT_TYPES,
  OAUTH_CLIENT_ENVIRONMENTS,
  OAUTH_APPLICATION_TYPES,
  type OAuthClientType,
  type OAuthClientEnvironment,
  type OAuthApplicationType,
} from '../utils/constant.js';
import { UtilFields } from './util.fields.js';

export const domainRegex = /^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;

export class ClientZSchema {
  static addClientSchema = z.object({
    body: z.object({
      name: z.string().trim().min(1, 'Client name is required'),
      project_id: z.string().optional(),
      has_domain: z.enum(['yes', 'no']).optional(),
      domain: z.string().optional(),
      slug: z.string().optional(),
      application_type: z
        .enum(
          Object.values(OAUTH_APPLICATION_TYPES) as [OAuthApplicationType, ...OAuthApplicationType[]],
        )
        .optional(),
      client_type: z
        .enum(Object.values(OAUTH_CLIENT_TYPES) as [OAuthClientType, ...OAuthClientType[]])
        .optional(),
      javascript_origins: z.array(z.string()).optional(),
      redirect_uris: z.array(z.string()).optional(),
    }),
  });

  static verifyDomainSchema = z.object({
    params: z.object({
      client_id: UtilFields.clientIdField,
    }),
  });

  static manageRedirectsSchema = z.object({
    params: z.object({
      client_id: UtilFields.clientIdField,
    }),
    body: z.object({
      redirect_uri: UtilFields.redirectUriField,
      action: z
        .enum(['add', 'del'])
        .refine((v) => v === 'add' || v === 'del', "Action must be either 'add' or 'del'."),
    }),
  });

  static clientIdSchema = z.object({
    params: z.object({
      client_id: UtilFields.clientIdField,
    }),
  });

  static rotateSecretSchema = z.object({
    body: z.object({
      client_id: UtilFields.clientIdField,
    }),
  });

  static updateEnvironmentSchema = z.object({
    params: z.object({
      client_id: UtilFields.clientIdField,
    }),
    body: z.object({
      environment: z
        .enum(
          Object.values(OAUTH_CLIENT_ENVIRONMENTS) as [OAuthClientEnvironment, ...OAuthClientEnvironment[]],
        )
        .optional(),
    }),
  });

  static updateClientSettingsSchema = z.object({
    params: z.object({
      client_id: UtilFields.clientIdField,
    }),
    body: z.object({
      name: z.string().optional(),
      domain: z.string().optional(),
    }),
  });

  static updateClientTypeSchema = z.object({
    params: z.object({
      client_id: UtilFields.clientIdField,
    }),
    body: z.object({
      client_type: z.enum(Object.values(OAUTH_CLIENT_TYPES) as [OAuthClientType, ...OAuthClientType[]]),
    }),
  });

  // JWKS

  static jwksSchema = z.object({
    params: {
      client_id: UtilFields.clientIdField,
    },
  });
}
