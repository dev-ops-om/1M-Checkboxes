import ApiError from '../../common/utils/ApiError.js';
import AuthorizeDto from './dto/authorize.dto.js';
import * as oidcService from './oidc.service.js';

export const discovery = (req, res, next) => {
  try {
    const metadata = oidcService.discovery();
    return res.json(metadata);
  } catch (error) {
    next(error);
  }
};

export const jwks = async (req, res, next) => {
  try {
    const keys = await oidcService.getJWKS();
    return res.json(keys);
  } catch (error) {
    next(error);
  }
};

export const authorize = async (req, res, next) => {
  try {
    // Validate query params using AuthorizeDto
    const { errors, value } = AuthorizeDto.validateQuery(req.query);
    if (errors) {
      throw ApiError.badRequest(errors.join('; '));
    }

    const redirectUrl = await oidcService.authorize({
      user: req.user,
      ...value,
    });

 
    return res.json({ redirectUrl });
  } catch (error) {
    next(error);
  }
};




export const token = async (req, res, next) => {
  try {
    const { grant_type } = req.body;

    if (grant_type === 'authorization_code') {
      const tokens = await oidcService.exchangeCode(req.body);
      return res.json(tokens);
    }

    if (grant_type === 'refresh_token') {
      const tokens = await oidcService.refreshAccessToken(req.body);
      return res.json(tokens);
    }

    throw ApiError.badRequest('Unsupported grant_type');
  } catch (error) {
    next(error);
  }
};

export const userinfo = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Bearer access token is required');
    }

    const accessToken = authHeader.split(' ')[1];
    const claims = await oidcService.getUserInfo(accessToken);
    return res.json(claims);
  } catch (error) {
    next(error);
  }
};