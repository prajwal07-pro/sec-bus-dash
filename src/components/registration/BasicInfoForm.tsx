import { motion } from 'framer-motion';
import { User, IdCard, Phone } from 'lucide-react';
import { UserRole } from '@/types/registration';

interface BasicInfoFormProps {
  role: UserRole;
  formData: {
    name: string;
    email: string;
    password: string;
  };
  onUpdateField: (field: string, value: string) => void;
}

const BasicInfoForm = ({ role, formData, onUpdateField }: BasicInfoFormProps) => {
  const accentColor = role === 'guard' ? 'guard' : 'secondary';
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="w-full max-w-lg mx-auto"
    >
      <div className="text-center mb-10">
        <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
          BASIC INFORMATION
        </h2>
        <p className="text-muted-foreground text-lg">
          Enter your credentials for{' '}
          <span className={role === 'guard' ? 'text-guard' : 'text-secondary'}>
            {role === 'guard' ? 'Security Guard' : 'Bus Driver'}
          </span>{' '}
          registration
        </p>
      </div>

      <div className="glass-card rounded-2xl p-8 space-y-6">
        {/* Name Field */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <User className={`w-4 h-4 ${role === 'guard' ? 'text-guard' : 'text-secondary'}`} />
            Full Name
          </label>
          <motion.input
            whileFocus={{ scale: 1.01 }}
            type="text"
            value={formData.name}
            onChange={(e) => onUpdateField('name', e.target.value)}
            placeholder="Enter your full name"
            className={`tactical-input w-full focus:ring-${accentColor}/50 focus:border-${accentColor}/50`}
          />
        </div>

        {/* Email Field */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <User className={`w-4 h-4 ${role === 'guard' ? 'text-guard' : 'text-secondary'}`} />
            Email Address
          </label>
          <motion.input
            whileFocus={{ scale: 1.01 }}
            type="email"
            value={formData.email}
            onChange={(e) => onUpdateField('email', e.target.value)}
            placeholder="your@email.com"
            className={`tactical-input w-full focus:ring-${accentColor}/50 focus:border-${accentColor}/50`}
          />
        </div>

        {/* Password Field */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <User className={`w-4 h-4 ${role === 'guard' ? 'text-guard' : 'text-secondary'}`} />
            Secure Password
          </label>
          <motion.input
            whileFocus={{ scale: 1.01 }}
            type="password"
            value={formData.password}
            onChange={(e) => onUpdateField('password', e.target.value)}
            placeholder="••••••••"
            className={`tactical-input w-full focus:ring-${accentColor}/50 focus:border-${accentColor}/50`}
          />
        </div>
      </div>
    </motion.div>
  );
};

export default BasicInfoForm;
