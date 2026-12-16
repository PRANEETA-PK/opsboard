import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../middleware/authMiddleware.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validateLoginInput, validateRegisterInput } from '../utils/validators.js';

/**
 * Signs a JWT access token for a user document.
 */
function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    getJwtSecret(),
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
}

/**
 * POST /api/auth/register
 * Creates a new team member account and returns an access token.
 */
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = validateRegisterInput(req.body);

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, {
      email: 'Email is already registered.',
    });
  }

  const user = await User.create({ name, email, password, role });
  const token = signAuthToken(user);

  res.status(201).json({
    success: true,
    message: 'Account registered successfully.',
    data: {
      token,
      user: user.toSafeObject(),
    },
  });
});

/**
 * POST /api/auth/login
 * Authenticates an existing user and returns an access token.
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = validateLoginInput(req.body);

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signAuthToken(user);

  res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    data: {
      token,
      user: user.toSafeObject(),
    },
  });
});

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile.
 */
export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user.toSafeObject(),
    },
  });
});

/**
 * GET /api/auth/members
 * Returns all registered team members for assignee selection.
 */
export const listMembers = asyncHandler(async (_req, res) => {
  const members = await User.find({}, 'name email role').sort({ name: 1 }).lean();
  res.status(200).json({
    success: true,
    data: {
      members: members.map((member) => ({
        id: member._id,
        name: member.name,
        email: member.email,
        role: member.role,
      })),
    },
  });
});
