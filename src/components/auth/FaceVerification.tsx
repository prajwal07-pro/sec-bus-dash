import { useState } from 'react';
import { toast } from 'sonner';
import BiometricCapture from '@/components/registration/BiometricCapture';
import { verifyOwnFace } from '@/lib/biometrics';
import type { UserRole } from '@/types/registration';

export default function FaceVerification({ role, enrolled }: { role: UserRole; enrolled: boolean }) {
  const [open, setOpen] = useState(false);
  if (!enrolled) return null;
  const onCapture = async (descriptor: number[]) => {
    try {
      const matched = await verifyOwnFace(descriptor);
      if (matched) toast.success('Face verified');
      else toast.error('Face did not match');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Face check failed'); }
    finally { setOpen(false); }
  };
  return <>
    <button className="fixed bottom-5 right-5 z-40 px-4 py-2 rounded-xl bg-primary text-primary-foreground shadow-lg" onClick={() => setOpen(true)}>Verify face</button>
    {open && <div className="fixed inset-0 z-50 bg-black/80 overflow-y-auto p-4">
      <div className="max-w-lg mx-auto space-y-3">
        <button className="text-white hover:underline" onClick={() => setOpen(false)}>Close face check</button>
        <p className="text-sm text-white">Optional client-side prototype check after password sign-in. This does not create an Auth session.</p>
        <BiometricCapture role={role} onCapture={onCapture} capturedVector={null} />
      </div>
    </div>}
  </>;
}
