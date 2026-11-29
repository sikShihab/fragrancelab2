import { adminAuth } from './firebase-admin.ts';
import { getOrCreateUser } from '../db/users.ts';

export async function requireAuthUser(req: Request) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const dbUser = await getOrCreateUser(
      decoded.uid,
      decoded.email ?? '',
      typeof decoded.name === 'string' ? decoded.name : undefined
    );
    return { decoded, dbUser };
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return null;
  }
}
