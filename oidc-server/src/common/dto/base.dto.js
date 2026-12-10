import Joi from 'joi';

class BaseDto {
  static schema = Joi.object({});

  static validate(data) {
    const { error, value } = this.schema.validate(data, {
      abortEarly: false,    // collect ALL errors, not just first one
      stripUnknown: true,   // remove any fields not in schema (security!)
    });

    if (error) {
      const errors = error.details.map((detail) => detail.message);
      return { errors, value: null };
    }

    return { errors: null, value };
  }
}

export default BaseDto;