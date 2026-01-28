export type UserRole = 'guard' | 'driver';

export interface RegistrationData {
  name: string;
  role: UserRole;
  email: string;
  password?: string;
  faceVector: number[];
  isAuthorized: boolean;
}

export interface WizardStep {
  id: number;
  title: string;
  description: string;
}
