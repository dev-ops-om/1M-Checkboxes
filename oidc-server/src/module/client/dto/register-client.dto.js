import Joi from 'joi';
import BaseDto from '../../../common/dto/base.dto.js';

class RegisterClientDto extends BaseDto {
  static schema = Joi.object({
    app_name: Joi.string().trim().min(2).max(100).required(),

   
    redirect_uris: Joi.array()
      .items(Joi.string().uri().required())
      .min(1)
      .required()
      .messages({
        'array.min': 'At least one redirect URI is required',
        'string.uri': 'Each redirect URI must be a valid URL',
      }),
  });
}

export default RegisterClientDto;