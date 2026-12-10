// import { Router } from 'express';
// import * as clientService from './client.service.js';
// import ApiResponse from '../../common/utils/api-response.js';
// import ApiError from '../../common/utils/api-error.js';

// const router = Router();

// router.post('/register', async (req, res, next) => {
//   try {
//     const { app_name, redirect_uris } = req.body;

//     if (!app_name || !redirect_uris || !Array.isArray(redirect_uris)) {
//       throw ApiError.badRequest('app_name and redirect_uris (array) are required');
//     }

//     const client = await clientService.registerClient({ app_name, redirect_uris });
//     return ApiResponse.created(res, 'Client registered successfully', client);
//   } catch (error) {
//     next(error);
//   }
// });


// router.get('/:clientId', async (req, res, next) => {
//   try {
//     const client = await clientService.getClient(req.params.clientId);
//     return ApiResponse.ok(res, 'Client found', client);
//   } catch (error) {
//     next(error);
//   }
// });

// export default router;


import { Router } from 'express';
import * as controller from './client.controller.js';
import validate from '../../common/middleware/validate.middleware.js';
import RegisterClientDto from './dto/register-client.dto.js';

const router = Router();

router.post('/register', validate(RegisterClientDto), controller.registerClient);
router.get('/:clientId',                              controller.getClient);

export default router;