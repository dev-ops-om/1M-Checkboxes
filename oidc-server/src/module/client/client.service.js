import crypto from 'node:crypto';
import Client from './client.model.js';
import ApiError from '../../common/utils/ApiError.js';


export const registerClient = async ({ app_name, redirect_uris }) => {

  const client_id = crypto.randomBytes(16).toString('hex');


  const client_secret = crypto.randomBytes(32).toString('hex');

  await Client.create({ client_id, client_secret, app_name, redirect_uris });

  return { client_id, client_secret, app_name, redirect_uris };
};


export const getClient = async (clientId) => {
  const client = await Client.findOne({ client_id: clientId });
  if (!client) throw ApiError.notFound('Client not found');
  return client;
};


export const getClientWithSecret = async (clientId) => {
  const client = await Client.findOne({ client_id: clientId }).select('+client_secret');
  if (!client) throw ApiError.notFound('Client not found');
  return client;
};