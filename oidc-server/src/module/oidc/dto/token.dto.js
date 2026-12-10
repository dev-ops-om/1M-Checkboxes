import Joi from 'joi';
import BaseDto from '../../../common/dto/base.dto.js';

class TokenDto extends BaseDto {
  static schema = Joi.object({
    grant_type:    Joi.string().valid('authorization_code', 'refresh_token').required(),
    // For authorization_code grant:
    code:          Joi.string().when('grant_type', {
                     is: 'authorization_code',
                     then: Joi.required(),
                     otherwise: Joi.optional(),
                   }),
    redirect_uri:  Joi.string().uri().when('grant_type', {
                     is: 'authorization_code',
                     then: Joi.required(),
                     otherwise: Joi.optional(),
                   }),
    code_verifier: Joi.string().when('grant_type', {
                     is: 'authorization_code',
                     then: Joi.required(),  // PKCE: required
                     otherwise: Joi.optional(),
                   }),
    // For refresh_token grant:
    refresh_token: Joi.string().when('grant_type', {
                     is: 'refresh_token',
                     then: Joi.required(),
                     otherwise: Joi.optional(),
                   }),
    // Both grant types need these:
    client_id:     Joi.string().required(),
    client_secret: Joi.string().required(),
  });
}

export default TokenDto;