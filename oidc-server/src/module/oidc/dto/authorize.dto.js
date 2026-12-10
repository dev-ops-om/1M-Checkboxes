import Joi from 'joi';
import BaseDto from '../../../common/dto/base.dto.js';

class AuthorizeDto extends BaseDto {
  
  static validateQuery(query) {
    const { error, value } = this.schema.validate(query, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((d) => d.message);
      return { errors, value: null };
    }

    return { errors: null, value };
  }

  static schema = Joi.object({
    client_id:             Joi.string().required(),
    redirect_uri:          Joi.string().uri().required(),
    response_type:         Joi.string().valid('code').required(),
    scope:                 Joi.string().required(),  // e.g. "openid email profile"
    state:                 Joi.string().optional(),  // CSRF protection token from client
    nonce:                 Joi.string().optional(),  // replay protection
    code_challenge:        Joi.string().required(),  // PKCE: SHA256(code_verifier)
    code_challenge_method: Joi.string().valid('S256').default('S256'),
  });
}

export default AuthorizeDto;