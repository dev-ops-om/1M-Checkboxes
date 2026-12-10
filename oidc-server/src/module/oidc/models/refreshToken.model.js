import mongoose from 'mongoose';

const refreshTokenSchema = new mongoose.Schema(
  {
    token_hash: { type: String, required: true, unique: true, index: true },

    user_id:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    client_id: { type: String, required: true },
    scope:     { type: String, required: true },

    expires_at: { type: Date, required: true },

   
    is_revoked: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const RefreshToken = mongoose.model('RefreshToken', refreshTokenSchema);