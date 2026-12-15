import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { COLLECTIONS } from '@/schema/constants';

export async function verifyOwnFace(descriptor: number[]): Promise<boolean> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in with your password first.');
  if (descriptor.length !== 128) throw new Error('Could not extract a valid face descriptor.');
  const snap = await getDoc(doc(db, COLLECTIONS.BIOMETRICS, uid));
  const stored = snap.data()?.faceDescriptor;
  if (!Array.isArray(stored) || stored.length !== 128) throw new Error('No enrolled face was found for this account.');
  const distance = Math.sqrt(descriptor.reduce((sum, value, i) => sum + (value - stored[i]) ** 2, 0));
  return distance < 0.55;
}
