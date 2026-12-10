import mongoose from 'mongoose';

const authCodeSchema = new mongoose.Schema(
  {
    
    code: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    user_id:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    client_id: { type: String, required: true },

    
    redirect_uri: { type: String, required: true },

    scope: { type: String, default: '' },

    nonce: { type: String },

   
    code_challenge: {
      type: String,
      required: true,
    },
    code_challenge_method: {
      type: String,
      default: 'S256', 
    },


    expires_at: { type: Date, required: true },

    
    is_used: { type: Boolean, default: false },
  },
  { timestamps: true }
);


authCodeSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('AuthCode', authCodeSchema);