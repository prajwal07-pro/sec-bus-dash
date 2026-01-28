import { motion } from 'framer-motion';
import { Shield, Bus } from 'lucide-react';
import { UserRole } from '@/types/registration';

interface RoleSelectionProps {
  selectedRole: UserRole | null;
  onSelectRole: (role: UserRole) => void;
}

const RoleSelection = ({ selectedRole, onSelectRole }: RoleSelectionProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="w-full max-w-4xl mx-auto"
    >
      <div className="text-center mb-12">
        <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
          SELECT YOUR ROLE
        </h2>
        <p className="text-muted-foreground text-lg">
          Choose your designation to proceed with biometric registration
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Security Guard Card */}
        <motion.div
          whileHover={{ scale: 1.02, y: -5 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onSelectRole('guard')}
          className={`glass-card role-card-guard rounded-2xl p-8 ${
            selectedRole === 'guard' ? 'selected' : ''
          }`}
        >
          <div className="flex flex-col items-center text-center">
            <motion.div
              animate={selectedRole === 'guard' ? { scale: [1, 1.1, 1] } : {}}
              transition={{ duration: 0.5, repeat: selectedRole === 'guard' ? Infinity : 0, repeatDelay: 1 }}
              className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 ${
                selectedRole === 'guard' 
                  ? 'bg-guard/20 glow-guard' 
                  : 'bg-muted/50'
              }`}
            >
              <Shield 
                className={`w-12 h-12 ${
                  selectedRole === 'guard' ? 'text-guard' : 'text-muted-foreground'
                }`} 
              />
            </motion.div>
            
            <h3 className={`font-display text-2xl font-bold mb-3 ${
              selectedRole === 'guard' ? 'text-guard' : 'text-foreground'
            }`}>
              SECURITY GUARD
            </h3>
            
            <p className="text-muted-foreground text-lg mb-6">
              Protect & Verify
            </p>
            
            <ul className="text-sm text-muted-foreground space-y-2">
              <li className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${selectedRole === 'guard' ? 'bg-guard' : 'bg-muted-foreground'}`} />
                Digital Gate Verification
              </li>
              <li className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${selectedRole === 'guard' ? 'bg-guard' : 'bg-muted-foreground'}`} />
                Campus Lockdown Control
              </li>
              <li className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${selectedRole === 'guard' ? 'bg-guard' : 'bg-muted-foreground'}`} />
                Bus Arrival Monitoring
              </li>
            </ul>
          </div>
        </motion.div>

        {/* Bus Driver Card */}
        <motion.div
          whileHover={{ scale: 1.02, y: -5 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onSelectRole('driver')}
          className={`glass-card role-card-driver rounded-2xl p-8 ${
            selectedRole === 'driver' ? 'selected' : ''
          }`}
        >
          <div className="flex flex-col items-center text-center">
            <motion.div
              animate={selectedRole === 'driver' ? { scale: [1, 1.1, 1] } : {}}
              transition={{ duration: 0.5, repeat: selectedRole === 'driver' ? Infinity : 0, repeatDelay: 1 }}
              className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 ${
                selectedRole === 'driver' 
                  ? 'bg-secondary/20 glow-driver' 
                  : 'bg-muted/50'
              }`}
            >
              <Bus 
                className={`w-12 h-12 ${
                  selectedRole === 'driver' ? 'text-secondary' : 'text-muted-foreground'
                }`} 
              />
            </motion.div>
            
            <h3 className={`font-display text-2xl font-bold mb-3 ${
              selectedRole === 'driver' ? 'text-secondary' : 'text-foreground'
            }`}>
              BUS DRIVER
            </h3>
            
            <p className="text-muted-foreground text-lg mb-6">
              Route & Logistics
            </p>
            
            <ul className="text-sm text-muted-foreground space-y-2">
              <li className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${selectedRole === 'driver' ? 'bg-secondary' : 'bg-muted-foreground'}`} />
                Live GPS Beacon
              </li>
              <li className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${selectedRole === 'driver' ? 'bg-secondary' : 'bg-muted-foreground'}`} />
                One-Tap Route Alerts
              </li>
              <li className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${selectedRole === 'driver' ? 'bg-secondary' : 'bg-muted-foreground'}`} />
                Intelligent Navigation
              </li>
            </ul>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default RoleSelection;
