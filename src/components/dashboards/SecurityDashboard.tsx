import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Shield, 
  CheckCircle,
  Clock,
  User,
  Calendar,
  LogOut,
  Loader2,
  RefreshCw,
  MapPin,
  Building2,
  GraduationCap
} from 'lucide-react';
import { RegistrationData } from '@/types/registration';
import { db } from '@/lib/firebase';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  doc, 
  runTransaction,
  getDoc,
  orderBy,
  serverTimestamp
} from 'firebase/firestore';
import { toast } from 'sonner';
import { COLLECTIONS } from '@/schema/constants';
import { getDepartmentLabel, toSafeDate } from '@/schema/normalize';

interface SecurityDashboardProps {
  user: RegistrationData;
  onLogout: () => void;
}

// Interface matching GatePass.tsx logic
interface SecurityGatePass {
  id: string;
  userId: string;
  reason: string;
  status: string; // "APPROVED"
  
  // Timestamps
  outTime: string;        
  expectedReturn: string; 
  createdAt: any;

  // Joined Data
  studentName: string;
  department: string;
  semester: string;
  studentId?: string; // Optional if available
}

const SecurityDashboard = ({ user, onLogout }: SecurityDashboardProps) => {
  const [passes, setPasses] = useState<SecurityGatePass[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const snapshotSeqRef = useRef(0);

  const formatTime = (timestamp: any) => {
    const date = toSafeDate(timestamp);
    if (!date) return 'N/A';
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  useEffect(() => {
    setLoading(true);
    const passesRef = collection(db, COLLECTIONS.GATE_PASSES);
    const q = query(
      passesRef,
      where('status', '==', 'APPROVED'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      async (snapshot) => {
        const seq = ++snapshotSeqRef.current;
        try {
          const fullDataPromises = snapshot.docs.map(async (passDoc) => {
            const passData = passDoc.data();
            const studentUid = passData.studentUid || passData.userId;

            let studentName = passData.studentName || 'Unknown Student';
            let department = passData.department ? getDepartmentLabel(passData.department) : 'N/A';
            let semester = passData.semester || 'N/A';
            let studentId = passData.studentId || 'N/A';

            if (studentUid && (!passData.studentName || !passData.studentId)) {
              try {
                const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, studentUid));
                if (userDoc.exists()) {
                  const u = userDoc.data();
                  studentName = u.name || u.full_name || studentName;
                  department = getDepartmentLabel(u.department || u.branch);
                  semester = u.semester || semester;
                  studentId = u.studentId || u.usn || u.employeeId || studentId;
                }
              } catch (err) {
                console.error('Error fetching student details:', err);
              }
            }

            return {
              id: passDoc.id,
              userId: studentUid,
              reason: passData.reason,
              status: passData.status,
              outTime: formatTime(passData.outTime),
              expectedReturn: formatTime(passData.expectedReturn),
              createdAt: passData.createdAt,
              studentName,
              department,
              semester,
              studentId,
            } as SecurityGatePass;
          });

          const resolvedData = await Promise.all(fullDataPromises);
          if (seq === snapshotSeqRef.current) {
            setPasses(resolvedData);
            setLoading(false);
          }
        } catch (error) {
          console.error('Error processing security data:', error);
          toast.error('Sync Error');
          setLoading(false);
        }
      },
      (error) => {
        console.error('Snapshot error:', error);
        toast.error('Connection Error', { description: 'Unable to sync approved gate passes.' });
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [refreshTrigger]);

  const handleManualRefresh = () => {
    setRefreshTrigger((prev) => prev + 1);
    toast.info('Refreshing Feed...');
  };

  const handleProcessPass = async (passId: string, studentName: string) => {
    try {
      const passRef = doc(db, COLLECTIONS.GATE_PASSES, passId);
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(passRef);
        if (!snap.exists()) {
          throw new Error('Gate pass no longer exists');
        }
        const current = snap.data();
        if (current.status !== 'APPROVED') {
          throw new Error(`Cannot process pass with status "${current.status}"`);
        }
        tx.update(passRef, {
          status: 'COMPLETED',
          actualExitTime: serverTimestamp(),
          guardUid: user.uid || '',
          guardName: user.name || 'Security Guard',
          updatedAt: serverTimestamp(),
        });
      });

      toast.success('Pass Logged', {
        description: `${studentName} marked as exited.`,
      });
    } catch (error: any) {
      console.error('Error updating pass:', error);
      toast.error('Action Failed', { description: error?.message || 'Could not process gate pass' });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="py-4 px-6 border-b border-border/50 glass-panel sticky top-0 z-50 bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-guard/20 flex items-center justify-center glow-guard">
              <Shield className="w-5 h-5 text-guard" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-foreground">
                SECURITY TERMINAL
              </h1>
              <p className="text-xs text-muted-foreground">
                Officer: {user.name} • Live Feed
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-sm text-muted-foreground hidden sm:inline">Monitoring</span>
            </div>
            
            <button
              onClick={handleManualRefresh}
              className="p-2 hover:bg-muted rounded-full transition-colors"
              title="Force Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 text-muted-foreground ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button 
              onClick={onLogout}
              className="tactical-button-ghost text-sm"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="p-6 max-w-7xl mx-auto">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold flex items-center gap-3">
              <CheckCircle className="w-6 h-6 text-green-500" />
              Approved Gate Passes
              {passes.length > 0 && (
                <span className="text-sm font-normal text-muted-foreground ml-2 bg-muted px-3 py-1 rounded-full">
                  {passes.length} Pending Exit
                </span>
              )}
            </h2>
            <p className="text-muted-foreground mt-1">
              Verify student identity and approve exit.
            </p>
          </div>
        </div>

        {loading && passes.length === 0 ? (
          <div className="flex flex-col justify-center items-center py-20 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-4" />
            <p>Syncing Gate Database...</p>
          </div>
        ) : passes.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-border rounded-xl bg-muted/20">
            <Shield className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
            <h3 className="text-xl font-bold text-muted-foreground">No Approved Passes</h3>
            <p className="text-muted-foreground mt-2 max-w-md mx-auto">
              There are currently no students with "APPROVED" status waiting.
            </p>
            <button 
              onClick={handleManualRefresh}
              className="mt-4 text-sm text-primary hover:underline flex items-center justify-center gap-2 mx-auto"
            >
              <RefreshCw className="w-3 h-3" /> Check Again
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {passes.map((pass) => (
                <motion.div
                  key={pass.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="glass-card rounded-xl p-0 overflow-hidden border-l-4 border-l-green-500 shadow-md hover:shadow-lg transition-all"
                >
                  <div className="p-5">
                    {/* Header: Name and Department */}
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="font-bold text-lg text-foreground">
                          {pass.studentName}
                        </h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                            {pass.department}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            Sem: {pass.semester}
                          </span>
                        </div>
                      </div>
                      <span className="px-2 py-1 bg-green-500/10 text-green-500 text-xs font-bold rounded uppercase tracking-wider border border-green-500/20">
                        {pass.status}
                      </span>
                    </div>

                    {/* Details Body */}
                    <div className="space-y-3 mb-6 bg-muted/30 p-4 rounded-lg border border-border/50 text-sm">
                      <div className="flex items-start gap-3">
                        <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs text-muted-foreground">Reason</p>
                          <p className="font-medium text-foreground line-clamp-2">{pass.reason}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border/50">
                        <div className="flex items-start gap-2">
                          <Clock className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs text-muted-foreground">Out Time</p>
                            <p className="font-medium">{pass.outTime}</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <Clock className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs text-muted-foreground">Return By</p>
                            <p className="font-medium">{pass.expectedReturn}</p>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 pt-2 border-t border-border/50 text-xs text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        Approved: {formatTime(pass.createdAt)}
                      </div>
                    </div>

                    {/* Action Button */}
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleProcessPass(pass.id, pass.studentName)}
                      className="w-full py-3 bg-green-600 hover:bg-green-500 text-white font-bold rounded-lg flex items-center justify-center gap-2 transition-colors shadow-lg shadow-green-900/20"
                    >
                      <LogOut className="w-5 h-5" />
                      LOG EXIT & COMPLETE
                    </motion.button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>
    </div>
  );
};

export default SecurityDashboard;