import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';

const googleClient = process.env.GOOGLE_CLIENT_ID
  ? new OAuth2Client(process.env.GOOGLE_CLIENT_ID)
  : null;

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function hashRefreshToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function cookieOptions(maxAge, path = '/') {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge,
    path,
  };
}

function createAccessToken(user) {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not configured');
  return jwt.sign(
    { sub: user._id.toString(), email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '15m' },
  );
}

async function issueSession(res, user) {
  const accessToken = createAccessToken(user);
  const refreshToken = crypto.randomBytes(48).toString('hex');
  const refreshTokenHash = hashRefreshToken(refreshToken);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const now = new Date();
  await User.updateOne(
    { _id: user._id },
    [
      {
        $set: {
          refreshTokens: {
            $concatArrays: [
              {
                $filter: {
                  input: { $ifNull: ['$refreshTokens', []] },
                  as: 'refreshToken',
                  cond: { $gt: ['$$refreshToken.expiresAt', now] },
                },
              },
              [{ tokenHash: refreshTokenHash, expiresAt }],
            ],
          },
        },
      },
    ],
  );

  res.cookie('token', accessToken, cookieOptions(15 * 60 * 1000));
  res.cookie('refreshToken', refreshToken, cookieOptions(7 * 24 * 60 * 60 * 1000, '/api/auth'));
}

export async function register(req, res, next) {
  try {
    const email = req.body.email.toLowerCase();
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(409).json({ message: 'An account with this email already exists' });

    const passwordHash = await bcrypt.hash(req.body.password, 10);
    const user = await User.create({ name: req.body.name, email, passwordHash, provider: 'local' });
    await issueSession(res, user);

    return res.status(201).json({ message: 'Registration successful', user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+passwordHash');
    if (!user || user.provider !== 'local' || !user.passwordHash) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const passwordMatches = await bcrypt.compare(req.body.password, user.passwordHash);
    if (!passwordMatches) return res.status(401).json({ message: 'Invalid email or password' });

    await issueSession(res, user);
    return res.status(200).json({ message: 'Login successful', user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function googleLogin(req, res, next) {
  try {
    if (!googleClient || !process.env.GOOGLE_CLIENT_ID) {
      return res.status(503).json({ message: 'Google OAuth is not configured' });
    }

    let ticket;
    try {
      ticket = await googleClient.verifyIdToken({
        idToken: req.body.credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
    } catch (error) {
      if (error.message?.startsWith('Token used too early') || error.message?.startsWith('Token used too late')) {
        console.warn('Google ID token rejected because the server clock is out of sync.');
        return res.status(503).json({ message: 'Server clock is out of sync. Sync Windows time and try again.' });
      }
      console.warn('Google ID token verification failed:', error.name);
      return res.status(401).json({ message: 'Invalid Google identity token' });
    }
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      return res.status(401).json({ message: 'Google identity verification failed' });
    }

    const email = payload.email.toLowerCase();
    let user = await User.findOne({ googleId: payload.sub }) || await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name: payload.name || payload.email.split('@')[0],
        email,
        provider: 'google',
        googleId: payload.sub,
      });
    } else if (user.googleId && user.googleId !== payload.sub) {
      return res.status(409).json({ message: 'This email is linked to a different Google account' });
    } else if (!user.googleId) {
      user.googleId = payload.sub;
      await user.save();
    }

    await issueSession(res, user);
    return res.status(200).json({ message: 'Google login successful', user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function refresh(req, res, next) {
  try {
    const presentedToken = req.cookies?.refreshToken;
    if (!presentedToken) return res.status(401).json({ message: 'Refresh session required' });

    const presentedHash = hashRefreshToken(presentedToken);
    const user = await User.findOne({ 'refreshTokens.tokenHash': presentedHash }).select('+refreshTokens');
    if (!user) return res.status(401).json({ message: 'Invalid or expired refresh session' });

    const stored = user.refreshTokens.find((item) => item.tokenHash === presentedHash);
    if (!stored || stored.expiresAt <= new Date()) {
      return res.status(401).json({ message: 'Invalid or expired refresh session' });
    }

    user.refreshTokens = user.refreshTokens.filter((item) => item.tokenHash !== presentedHash);
    await user.save();

    await issueSession(res, user);
    return res.status(200).json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function logout(req, res) {
  const refreshToken = req.cookies?.refreshToken;
  if (refreshToken) {
    const refreshTokenHash = hashRefreshToken(refreshToken);
    await User.updateOne(
      { 'refreshTokens.tokenHash': refreshTokenHash },
      { $pull: { refreshTokens: { tokenHash: refreshTokenHash } } },
    );
  }

  res.clearCookie('token', cookieOptions(0));
  res.clearCookie('refreshToken', cookieOptions(0, '/api/auth'));
  return res.status(200).json({ message: 'Logged out successfully' });
}

export function getProfile(req, res) {
  return res.status(200).json({ user: publicUser(req.user) });
}

export function verify(req, res) {
  return res.status(200).json({ authenticated: true, user: publicUser(req.user) });
}

export async function getSession(req, res) {
  const token = req.cookies?.token;
  if (!token) return res.status(200).json({ authenticated: false, user: null });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(200).json({ authenticated: false, user: null });
  }

  if (!payload.sub) return res.status(200).json({ authenticated: false, user: null });
  const user = await User.findById(payload.sub);
  if (!user) return res.status(200).json({ authenticated: false, user: null });
  return res.status(200).json({ authenticated: true, user: publicUser(user) });
}
