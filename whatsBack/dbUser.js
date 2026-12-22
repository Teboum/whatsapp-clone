import mongoose from 'mongoose';

// Un utilisateur, identifié par son numéro de téléphone.
const userSchema = mongoose.Schema(
  {
    name: { type: String, require: true },
    phone: { type: String, require: true, unique: true },
    // URL de la photo de profil (Cloudinary). 'picture' = pas de photo.
    picture: { type: String, require: true, default: 'picture' },
    status: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('user', userSchema);
