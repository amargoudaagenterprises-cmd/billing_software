import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  role: string;
  email: string;
  passwordHash: string;
  resetOtp?: string;
  resetOtpExpiry?: Date;
  resetToken?: string;
  resetTokenExpiry?: Date;
}

const UserSchema: Schema = new Schema({
  name: { type: String, required: true, default: 'Admin' },
  role: { type: String, required: true, default: 'Operator' },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  resetOtp: { type: String },
  resetOtpExpiry: { type: Date },
  resetToken: { type: String },
  resetTokenExpiry: { type: Date },
}, { timestamps: true });

export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
