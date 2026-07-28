import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  role: string;
  email: string;
  passwordHash: string;
}

const UserSchema: Schema = new Schema({
  name: { type: String, required: true, default: 'Admin' },
  role: { type: String, required: true, default: 'Operator' },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
}, { timestamps: true });

export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
