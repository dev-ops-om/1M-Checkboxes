import * as clientService from './client.service.js';
import ApiResponse from '../../common/utils/api-response.js';

export const registerClient = async (req, res, next) => {
  try {
    const { app_name, redirect_uris } = req.body;
    const client = await clientService.registerClient({ app_name, redirect_uris });
    return ApiResponse.created(
      res,
      'Client registered. Save your client_secret — it will not be shown again.',
      client
    );
  } catch (error) {
    next(error);
  }
};

export const getClient = async (req, res, next) => {
  try {
    const client = await clientService.getClient(req.params.clientId);
    return ApiResponse.ok(res, 'Client found', client);
  } catch (error) {
    next(error);
  }
};