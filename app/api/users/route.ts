import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import bcrypt from 'bcryptjs';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['Admin']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const users = await User.find({}, { 
      passwordHash: 0, 
      resetOtp: 0, 
      resetOtpExpiry: 0, 
      resetToken: 0, 
      resetTokenExpiry: 0 
    }).sort({ createdAt: 1 });
    return NextResponse.json(users);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['Admin']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const body = await req.json();
    const { name, role, email, password } = body;

    if (!email || !password || !name) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const assignedRole = role || 'Operator';
    if (!['Admin', 'Operator'].includes(assignedRole)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return NextResponse.json({ error: 'User already exists' }, { status: 400 });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      name,
      role: assignedRole,
      email,
      passwordHash
    });

    const userObj = newUser.toObject();
    delete userObj.passwordHash;
    delete userObj.resetOtp;
    delete userObj.resetOtpExpiry;
    delete userObj.resetToken;
    delete userObj.resetTokenExpiry;

    return NextResponse.json(userObj, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 });
  }
}
