import mongoose from 'mongoose';

const accessTokenSchema = new mongoose.Schema({

  token_hash: { type: String, required: true, unique: true, index: true },

  user_id:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  client_id: { type: String, required: true },
  scope:     { type: String, default: '' },


  expires_at: { type: Date, required: true },
});


accessTokenSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('AccessToken', accessTokenSchema);