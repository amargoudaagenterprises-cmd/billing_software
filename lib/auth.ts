import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'secret';

export async function requireAuth(req: NextRequest, allowedRoles?: string[]) {
  const token = req.cookies.get('token')?.value;
  if (!token) return { error: 'Unauthorized', status: 401 };

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    if (!decoded.userId) return { error: 'Unauthorized', status: 401 };

    await dbConnect();
    const user = await User.findById(decoded.userId).lean();
    
    if (!user) return { error: 'Unauthorized', status: 401 };

    if (allowedRoles && allowedRoles.length > 0) {
      if (!allowedRoles.includes(user.role)) {
        return { error: 'Forbidden', status: 403 };
      }
    }

    return { user };
  } catch (err) {
    return { error: 'Unauthorized', status: 401 };
  }
}
