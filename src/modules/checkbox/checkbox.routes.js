import { Router } from 'express';
import * as controller from './checkbox.controller.js';

const router = Router();

router.get('/', controller.getCheckboxes);
router.get('/stats', controller.getStats);

export default router;