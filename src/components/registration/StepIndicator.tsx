import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { WizardStep } from '@/types/registration';
import { UserRole } from '@/types/registration';

interface StepIndicatorProps {
  steps: WizardStep[];
  currentStep: number;
  role: UserRole | null;
}

const StepIndicator = ({ steps, currentStep, role }: StepIndicatorProps) => {
  const accentColor = role === 'driver' ? 'secondary' : 'primary';
  
  return (
    <div className="flex items-center justify-center mb-12">
      {steps.map((step, index) => (
        <div key={step.id} className="flex items-center">
          {/* Step circle */}
          <motion.div
            initial={false}
            animate={{
              scale: currentStep === index ? 1.1 : 1,
              backgroundColor: 
                currentStep > index 
                  ? `hsl(var(--${accentColor}))` 
                  : currentStep === index 
                    ? 'transparent' 
                    : 'transparent'
            }}
            className={`relative w-12 h-12 rounded-full flex items-center justify-center border-2 transition-colors duration-300 ${
              currentStep > index
                ? `border-${accentColor} bg-${accentColor}`
                : currentStep === index
                  ? `border-${accentColor} ${role === 'driver' ? 'glow-driver' : 'glow-guard'}`
                  : 'border-muted-foreground/30'
            }`}
          >
            {currentStep > index ? (
              <Check className={`w-5 h-5 text-${accentColor}-foreground`} />
            ) : (
              <span className={`font-display font-bold ${
                currentStep === index ? `text-${accentColor}` : 'text-muted-foreground'
              }`}>
                {step.id}
              </span>
            )}
            
            {/* Pulse ring for current step */}
            {currentStep === index && (
              <motion.div
                initial={{ scale: 1, opacity: 0.5 }}
                animate={{ scale: 1.5, opacity: 0 }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className={`absolute inset-0 rounded-full border-2 border-${accentColor}`}
              />
            )}
          </motion.div>

          {/* Connector line */}
          {index < steps.length - 1 && (
            <div className="relative w-24 md:w-32 h-0.5 mx-2">
              <div className="absolute inset-0 bg-muted-foreground/20" />
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: currentStep > index ? 1 : 0 }}
                transition={{ duration: 0.3 }}
                className={`absolute inset-0 bg-${accentColor} origin-left`}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default StepIndicator;
