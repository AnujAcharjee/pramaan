import { Router } from 'express';
import { developerApiController } from '../../../controllers/api/developerApi.controller.js';
import { Authentication, Authorize } from '../../../middlewares/authMiddleware.js';
import { ROLES } from '../../../utils/constant.js';
import { ClientZSchema } from '../../../validators/client.validators.js';
import { validateRequest } from '../../../middlewares/validateRequest.js';
import { upload } from '../../../middlewares/upload.js';

const router = Router();

router.use(Authentication.ssr('default'), Authorize.role([ROLES.USER, ROLES.DEVELOPER]));

// Projects (Google Cloud Auth Platform structure)
router.get('/projects', developerApiController.listProjects);
router.post('/projects', developerApiController.createProject);
router.get('/projects/:project_id', developerApiController.getProject);
router.put('/projects/:project_id/branding', developerApiController.updateProjectBranding);
router.post('/projects/:project_id/logo', upload.single('logo'), developerApiController.uploadProjectLogo);
router.delete('/projects/:project_id/logo', developerApiController.removeProjectLogo);
router.post('/projects/:project_id/verify-domain', developerApiController.verifyProjectDomain);
router.put('/projects/:project_id/settings', developerApiController.updateProjectSettings);
router.delete('/projects/:project_id', developerApiController.deleteProject);

// Clients
router.get('/clients', developerApiController.listClients);
router.post(
  '/clients',
  validateRequest(ClientZSchema.addClientSchema),
  developerApiController.createClient,
);
router.get(
  '/clients/:client_id',
  Authorize.clientOwnership,
  developerApiController.getClient,
);
router.put(
  '/clients/:client_id',
  Authorize.clientOwnership,
  validateRequest(ClientZSchema.updateClientSettingsSchema),
  developerApiController.updateClient,
);
router.post(
  '/clients/:client_id/rotate-secret',
  Authorize.clientOwnership,
  developerApiController.rotateSecret,
);
router.post(
  '/clients/:client_id/redirect-uris',
  Authorize.clientOwnership,
  developerApiController.addRedirectUri,
);
router.delete(
  '/clients/:client_id/redirect-uris',
  Authorize.clientOwnership,
  developerApiController.removeRedirectUri,
);
router.post(
  '/clients/:client_id/javascript-origins',
  Authorize.clientOwnership,
  developerApiController.addJavascriptOrigin,
);
router.delete(
  '/clients/:client_id/javascript-origins',
  Authorize.clientOwnership,
  developerApiController.removeJavascriptOrigin,
);
router.post(
  '/clients/:client_id/verify-domain',
  Authorize.clientOwnership,
  developerApiController.verifyDomain,
);
router.post(
  '/clients/:client_id/environment',
  Authorize.clientOwnership,
  developerApiController.switchEnvironment,
);
router.post(
  '/clients/:client_id/type',
  Authorize.clientOwnership,
  developerApiController.switchClientType,
);
router.post(
  '/clients/:client_id/pkce',
  Authorize.clientOwnership,
  developerApiController.togglePkce,
);
router.post(
  '/clients/:client_id/status',
  Authorize.clientOwnership,
  developerApiController.toggleStatus,
);
router.delete(
  '/clients/:client_id',
  Authorize.clientOwnership,
  developerApiController.deleteClient,
);

export default router;
