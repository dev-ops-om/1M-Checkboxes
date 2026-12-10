import mongoose from 'mongoose';

const clientSchema = new mongoose.Schema(
  {
    
    client_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    
    client_secret: {
      type: String,
      required: true,
      select: false,
    },

    app_name: {
      type: String,
      required: [true, 'App name is required'],
      trim: true,
      minlength: 2,
    },

 
    redirect_uris: {
      type: [String],
      required: [true, 'At least one redirect URI is required'],
      validate: {
        validator: (arr) => arr.length > 0,
        message: 'At least one redirect URI is required',
      },
    },
  },
  { timestamps: true }
);

export default mongoose.model('Client', clientSchema);