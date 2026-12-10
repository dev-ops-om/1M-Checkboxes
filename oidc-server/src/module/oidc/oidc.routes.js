import { Router } from 'express';
import validate from '../../common/middleware/validate.middleware.js';
import { authenticate } from '../auth/auth.middleware.js';
import TokenDto from './dto/token.dto.js';
import * as controller from './oidc.controller.js';

const router = Router();

const requireLoginOrRedirect = (req, res, next) => {
  if (!req.headers.authorization) {
    const query = req.originalUrl.split('?')[1] || '';
    return res.redirect(`/login.html${query ? `?${query}` : ''}`);
  }
  return authenticate(req, res, next);
};

router.get('/authorize', requireLoginOrRedirect, controller.authorize);
router.post('/token', validate(TokenDto), controller.token);
router.get('/userinfo', controller.userinfo);

export default router;