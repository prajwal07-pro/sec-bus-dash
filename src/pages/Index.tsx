import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Shield, Mail, Lock, KeyRound, Loader2, AlertCircle } from 'lucide-react';
import { RegistrationData } from '@/types/registration';
import RegistrationWizard from '@/components/registration/RegistrationWizard';
import SecurityDashboard from '@/components/dashboards/SecurityDashboard';
import DriverDashboard from '@/components/dashboards/DriverDashboard';
import FaceVerification from '@/components/auth/FaceVerification';
import { toast } from 'sonner';
import { auth, db, firebaseConfigError } from '@/lib/firebase';
import { usePersonnelAuth } from '@/contexts/AuthContext';
import { getAuthError } from '@/lib/authErrors';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { COLLECTIONS } from '@/schema/constants';

const Index = () => {
  const { activeUser, authLoading, authError, setAuthError } = usePersonnelAuth();
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [resetMode, setResetMode] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setAuthError(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const snap = await getDoc(doc(db, COLLECTIONS.USERS, cred.user.uid));
      if (!snap.exists()) {
        setIsRegisterMode(true);
        throw new Error('Personnel profile missing. Complete registration with this email to request approval.');
      }
      const data = snap.data();
      if (data.role !== 'guard' && data.role !== 'driver') {
        await signOut(auth);
        throw new Error(`Access denied for role "${data.role}".`);
      }
      if (data.accountStatus !== 'active') {
        await signOut(auth);
        throw new Error(`Account is ${data.accountStatus}. Approval required before sign-in.`);
      }
      toast.success('Signed in successfully', { description: `Welcome back, ${data.name || 'Officer'}` });
    } catch (error: any) {
      const msg = getAuthError(error);
      setAuthError(msg);
      toast.error('Sign In Failed', { description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Please enter your email address');
      return;
    }
    setSubmitting(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      toast.success('Password reset link sent');
      setResetMode(false);
    } catch (error: any) {
      toast.error('Reset Failed', { description: getAuthError(error) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegistrationComplete = async (data: RegistrationData) => {
    try {
      if (!data.password || data.password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }

      const signedIn = auth.currentUser;
      const recovering = signedIn && signedIn.email?.toLowerCase() === data.email.trim().toLowerCase();
      const cred = recovering ? { user: signedIn } : await createUserWithEmailAndPassword(auth, data.email.trim(), data.password);
      const existing = await getDoc(doc(db, COLLECTIONS.USERS, cred.user.uid));
      if (existing.exists()) throw new Error('A profile already exists for this account.');
      const hasBio = Array.isArray(data.faceVector) && data.faceVector.length === 128;

      const batch = writeBatch(db);
      batch.set(doc(db, COLLECTIONS.USERS, cred.user.uid), {
        uid: cred.user.uid,
        name: data.name.trim(),
        email: cred.user.email || data.email.trim(),
        role: data.role,
        department: data.role === 'guard' ? 'Security' : 'Transport',
        hasBiometric: hasBio,
        accountStatus: 'pending_approval',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (hasBio && data.faceVector) {
        batch.set(doc(db, COLLECTIONS.BIOMETRICS, cred.user.uid), {
          uid: cred.user.uid,
          faceDescriptor: data.faceVector,
          modelVersion: 'face-api-ssd-mobilenetv1-128',
          consentGiven: true,
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      await signOut(auth);
      setIsRegisterMode(false);
      setAuthError(null);
      toast.success('Registration Submitted', {
        description: 'Your personnel account is pending administrator approval before activation.',
      });
    } catch (error: any) {
      console.error('Registration error:', error);
      toast.error('Registration Failed', {
        description: getAuthError(error),
      });
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    toast.info('Logged out successfully');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span>Loading terminal...</span>
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      {!activeUser ? (
        isRegisterMode ? (
          <div key="registration" className="min-h-screen bg-background">
            <RegistrationWizard onComplete={handleRegistrationComplete} />
            <div className="text-center pb-8">
              <button
                onClick={() => setIsRegisterMode(false)}
                className="text-primary hover:underline text-sm"
              >
                Already Registered? Sign In
              </button>
            </div>
          </div>
        ) : (
          <div key="login" className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
            <div className="w-full max-w-md glass-card p-8 rounded-2xl space-y-6">
              <div className="text-center space-y-2">
                <div className="inline-flex p-3 rounded-xl bg-primary/10 border border-primary/20 mb-2">
                  <Shield className="w-8 h-8 text-primary" />
                </div>
                <h1 className="font-display text-2xl font-bold text-foreground">
                  Security & Driver Portal
                </h1>
                <p className="text-sm text-muted-foreground">
                  {resetMode ? 'Reset your personnel password' : 'Sign in with your authorized credentials'}
                </p>
              </div>

              {(firebaseConfigError || authError) && (
                <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{firebaseConfigError || authError}</span>
                </div>
              )}

              {resetMode ? (
                <form onSubmit={handlePasswordReset} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                        placeholder="officer@college.edu"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Send Reset Link
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetMode(false)}
                    className="w-full text-xs text-muted-foreground hover:text-foreground"
                  >
                    Back to Sign In
                  </button>
                </form>
              ) : (
                <form onSubmit={handleEmailLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                        placeholder="officer@college.edu"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-medium text-muted-foreground">Password</label>
                      <button
                        type="button"
                        onClick={() => setResetMode(true)}
                        className="text-xs text-primary hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting || !!firebaseConfigError}
                    className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                    {submitting ? 'Signing In...' : 'Sign In'}
                  </button>
                </form>
              )}

              <div className="text-center pt-2 border-t border-border/50">
                <button
                  onClick={() => setIsRegisterMode(true)}
                  className="text-sm text-primary hover:underline"
                >
                  New Personnel? Register Account
                </button>
              </div>
            </div>
          </div>
        )
      ) : activeUser.role === 'guard' ? (
        <div key="security"><SecurityDashboard user={activeUser} onLogout={handleLogout} /><FaceVerification role="guard" enrolled={Boolean(activeUser.hasBiometric)} /></div>
      ) : (
        <div key="driver"><DriverDashboard user={activeUser} onLogout={handleLogout} /><FaceVerification role="driver" enrolled={Boolean(activeUser.hasBiometric)} /></div>
      )}
    </AnimatePresence>
  );
};

export default Index;
