import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { RegistrationData } from '@/types/registration';
import RegistrationWizard from '@/components/registration/RegistrationWizard';
import SecurityDashboard from '@/components/dashboards/SecurityDashboard';
import DriverDashboard from '@/components/dashboards/DriverDashboard';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { collection, getDocs, addDoc, query, where } from 'firebase/firestore';

const Index = () => {
  const [registeredUser, setRegisteredUser] = useState<RegistrationData | null>(null);
  const [isLoginMode, setIsLoginMode] = useState(false);

  // Helper function to calculate Euclidean distance between two face descriptors
  const calculateDistance = (v1: number[], v2: number[]) => {
    if (v1.length !== v2.length) return 1.0;
    return Math.sqrt(v1.reduce((sum, val, i) => sum + Math.pow(val - v2[i], 2), 0));
  };

  const handleLogin = async (faceVector: number[]) => {
    try {
      // Fetch all users to find a face match
      // Note: In a large production app, you would optimize this, but for this project it works fine.
      const usersRef = collection(db, 'users');
      const snapshot = await getDocs(usersRef);
      
      let bestMatch: RegistrationData | null = null;
      let minDistance = 0.6; // Threshold matching the Python backend

      snapshot.forEach((doc) => {
        const userData = doc.data();
        if (userData.faceDescriptor) {
          const distance = calculateDistance(faceVector, userData.faceDescriptor);
          if (distance < minDistance) {
            minDistance = distance;
            bestMatch = userData as RegistrationData;
          }
        }
      });

      if (bestMatch) {
        setRegisteredUser(bestMatch);
        toast.success('Login Successful', {
          description: `Welcome back, ${bestMatch.name}`,
        });
      } else {
        throw new Error('Face not recognized');
      }
    } catch (error: any) {
      toast.error('Login Failed', { description: error.message });
    }
  };

  const handleRegistrationComplete = async (data: RegistrationData) => {
    console.log('Registration data:', data);
    try {
      // Check if user already exists by email
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where("email", "==", data.email));
      const existingUser = await getDocs(q);

      if (!existingUser.empty) {
        throw new Error("User already registered with this email address");
      }

      // Save to Firestore directly
      await addDoc(usersRef, {
        name: data.name,
        email: data.email,
        password: data.password, // Note: Storing password as provided (consider hashing in real prod)
        role: data.role,
        faceDescriptor: data.faceVector,
      });

      setRegisteredUser(data);
      toast.success('Registration Complete!', {
        description: `Welcome ${data.name}. Redirecting to ${data.role === 'guard' ? 'Security' : 'Driver'} Portal...`,
      });
    } catch (error: any) {
      console.error('Registration error:', error);
      toast.error('Registration Failed', {
        description: error.message,
      });
    }
  };

  const handleLogout = () => {
    setRegisteredUser(null);
    toast.info('Logged out successfully');
  };

  return (
    <AnimatePresence mode="wait">
      {!registeredUser ? (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8">
          {isLoginMode ? (
            <div className="w-full max-w-lg">
              <div className="text-center mb-10">
                <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
                  FACE-ID LOGIN
                </h2>
                <p className="text-muted-foreground text-lg">
                  Position your face for biometric authentication
                </p>
              </div>
              
              <div className="glass-card p-8 rounded-2xl mb-8">
                <RegistrationWizard 
                  key="login-flow"
                  onComplete={handleRegistrationComplete}
                  isLoginOnly={true}
                  onLogin={handleLogin}
                />
              </div>

              <div className="text-center">
                <button 
                  onClick={() => setIsLoginMode(false)}
                  className="text-primary hover:underline"
                >
                  New Personnel? Register Instead
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full">
              <RegistrationWizard 
                key="registration"
                onComplete={handleRegistrationComplete} 
              />
              <div className="text-center mt-8">
                <button 
                  onClick={() => setIsLoginMode(true)}
                  className="text-primary hover:underline"
                >
                  Already Registered? Login with Face-ID
                </button>
              </div>
            </div>
          )}
        </div>
      ) : registeredUser.role === 'guard' ? (
        <SecurityDashboard 
          key="security"
          user={registeredUser} 
          onLogout={handleLogout}
        />
      ) : (
        <DriverDashboard 
          key="driver"
          user={registeredUser} 
          onLogout={handleLogout}
        />
      )}
    </AnimatePresence>
  );
};

export default Index;