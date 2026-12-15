import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle } from 'lucide-react';
import { UserRole, RegistrationData, WizardStep } from '@/types/registration';
import RoleSelection from './RoleSelection';
import BasicInfoForm from './BasicInfoForm';
import BiometricCapture from './BiometricCapture';
import StepIndicator from './StepIndicator';

const STEPS: WizardStep[] = [
  { id: 1, title: 'Role Selection', description: 'Choose your designation' },
  { id: 2, title: 'Basic Information', description: 'Enter your credentials' },
  { id: 3, title: 'Biometric Capture', description: 'Face recognition setup' },
];

interface RegistrationWizardProps {
  onComplete: (data: RegistrationData) => void;
  isLoginOnly?: boolean;
  onLogin?: (faceVector: number[]) => void;
}

const RegistrationWizard = ({ onComplete, isLoginOnly = false, onLogin }: RegistrationWizardProps) => {
  const [currentStep, setCurrentStep] = useState(isLoginOnly ? 2 : 0);
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [faceVector, setFaceVector] = useState<number[] | null>(null);
  const [faceConsent, setFaceConsent] = useState(false);

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleComplete = () => {
    if (selectedRole) {
      onComplete({
        name: formData.name,
        role: selectedRole,
        email: formData.email,
        password: formData.password,
        faceVector: faceConsent && faceVector ? faceVector : undefined,
        isAuthorized: false,
      });
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 0:
        return selectedRole !== null;
      case 1:
        return formData.name.trim().length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim()) && formData.password.length >= 6;
      case 2:
        return true;
      default:
        return false;
    }
  };

  const updateFormField = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="py-6 px-8 border-b border-border/50">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
              <span className="font-display font-bold text-primary">BC</span>
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-foreground">
                TACTICAL SECURITY & LOGISTICS
              </h1>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">
                Unified Campus Terminal
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 px-8 py-12">
        <div className="max-w-6xl mx-auto">
          {/* Step indicator */}
          <StepIndicator 
            steps={STEPS} 
            currentStep={currentStep} 
            role={selectedRole}
          />

          {/* Step content */}
          <div className="min-h-[500px]">
            <AnimatePresence mode="wait">
              {currentStep === 0 && (
                <RoleSelection
                  key="role"
                  selectedRole={selectedRole}
                  onSelectRole={setSelectedRole}
                />
              )}
              {currentStep === 1 && selectedRole && (
                <BasicInfoForm
                  key="info"
                  role={selectedRole}
                  formData={formData}
                  onUpdateField={updateFormField}
                />
              )}
              {currentStep === 2 && (
                <BiometricCapture
                  key="biometric"
                  role={selectedRole || 'guard'}
                  onCapture={isLoginOnly && onLogin ? onLogin : setFaceVector}
                  capturedVector={faceVector}
                />
              )}
            </AnimatePresence>
          </div>

          {currentStep === 2 && !isLoginOnly && (
            <label className="max-w-lg mx-auto flex gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={faceConsent} onChange={event => setFaceConsent(event.target.checked)} />
              I consent to storing my face descriptor privately. Face checking is optional prototype verification after password sign in.
            </label>
          )}

          {/* Navigation buttons */}
          {!isLoginOnly && (
            <div className="flex justify-between items-center mt-12 max-w-lg mx-auto">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleBack}
                disabled={currentStep === 0}
                className={`tactical-button-ghost flex items-center gap-2 ${
                  currentStep === 0 ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </motion.button>

              {currentStep < STEPS.length - 1 ? (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleNext}
                  disabled={!canProceed()}
                  className={`${
                    selectedRole === 'driver' 
                      ? 'tactical-button-secondary' 
                      : 'tactical-button-primary'
                  } flex items-center gap-2 ${
                    !canProceed() ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleComplete}
                  disabled={!canProceed()}
                  className={`${
                    selectedRole === 'driver' 
                      ? 'tactical-button-secondary' 
                      : 'tactical-button-primary'
                  } flex items-center gap-2 ${
                    !canProceed() ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  <CheckCircle className="w-4 h-4" />
                  Complete Registration
                </motion.button>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 px-8 border-t border-border/50">
        <div className="max-w-6xl mx-auto text-center text-sm text-muted-foreground">
          <p>Secure Biometric Enrollment System • All data encrypted</p>
        </div>
      </footer>
    </div>
  );
};

export default RegistrationWizard;
