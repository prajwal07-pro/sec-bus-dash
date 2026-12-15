export type UserRole = 'guard' | 'driver';

export interface RegistrationData {
  uid?: string;
  name: string;
  role: UserRole;
  email: string;
  password?: string;
  faceVector?: number[];
  hasBiometric?: boolean;
  accountStatus?: 'active' | 'pending_approval' | 'suspended';
  isAuthorized: boolean;
}

export interface WizardStep {
  id: number;
  title: string;
  description: string;
}
