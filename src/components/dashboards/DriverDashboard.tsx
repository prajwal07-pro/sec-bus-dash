import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bus, 
  Navigation, 
  Play, 
  Square,
  MapPin,
  CheckCircle,
  Loader2,
  Settings,
  AlertTriangle
} from 'lucide-react';
import { RegistrationData } from '@/types/registration';
import { db } from '@/lib/firebase';
import { 
  collection, 
  getDocs, 
  doc, 
  updateDoc,
  runTransaction,
  serverTimestamp
} from 'firebase/firestore';
import { toast } from 'sonner';
import { COLLECTIONS } from '@/schema/constants';

interface DriverDashboardProps {
  user: RegistrationData;
  onLogout: () => void;
}

interface BusData {
  id: string;
  busNumber: string;
  driver?: string;
  assignedDriverUid?: string | null;
  driverName?: string;
  activeTripId?: string | null;
  route: string;
  status: string;
  currentLocation?: {
    lat: number;
    lng: number;
  } | null;
}

const GPS_THROTTLE_MS = 20000;

const DriverDashboard = ({ user, onLogout }: DriverDashboardProps) => {
  const [buses, setBuses] = useState<BusData[]>([]);
  const [selectedBus, setSelectedBus] = useState<BusData | null>(null);
  const [isTripActive, setIsTripActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [loading, setLoading] = useState(true);
  const watchIdRef = useRef<number | null>(null);
  const lastWriteAtRef = useRef<number>(0);
  const lastPositionRef = useRef<{ lat: number; lng: number } | null>(null);
  const activeBusRef = useRef<BusData | null>(null);

  useEffect(() => {
    const fetchBuses = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, COLLECTIONS.BUSES));
        const busList = querySnapshot.docs
          .map((d) => ({ id: d.id, ...d.data() } as BusData))
          .filter((b) => !b.assignedDriverUid || b.assignedDriverUid === user.uid);
        setBuses(busList);
      } catch (error) {
        console.error('Error fetching buses:', error);
        toast.error('Failed to load buses');
      } finally {
        setLoading(false);
      }
    };

    fetchBuses();
  }, [user.uid]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      const active = activeBusRef.current;
      if (active) void updateDoc(doc(db, COLLECTIONS.BUSES, active.id), { status: 'STOPPED', activeTripId: null, speed: 0, lastLocationUpdate: serverTimestamp() });
    };
  }, []);

  const stopTripInternal = async (bus: BusData | null) => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsTripActive(false);
    setIsConnecting(false);
    activeBusRef.current = null;

    if (bus) {
      try {
        await updateDoc(doc(db, COLLECTIONS.BUSES, bus.id), {
          status: 'STOPPED',
          activeTripId: null,
          speed: 0,
          lastLocationUpdate: serverTimestamp(),
        });
        toast.info('Trip Ended', { description: 'Location sharing stopped.' });
      } catch (err) {
        console.error('Error stopping trip:', err);
      }
    }
  };

  const toggleTrip = async () => {
    if (isTripActive) {
      await stopTripInternal(selectedBus);
      return;
    }

    if (!selectedBus) return;
    if (!('geolocation' in navigator)) {
      toast.error('Not Supported', { description: 'Your device does not support GPS.' });
      return;
    }
    if (!window.isSecureContext) {
      toast.error('Security Error', {
        description: 'GPS requires HTTPS or localhost.',
      });
      return;
    }

    setIsConnecting(true);
    lastWriteAtRef.current = 0;
    lastPositionRef.current = null;
    const loadingToastId = toast.loading('Locking bus & requesting GPS...');

    try {
      const busRef = doc(db, COLLECTIONS.BUSES, selectedBus.id);
      const tripId = `trip_${Date.now()}`;
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(busRef);
        if (!snap.exists()) throw new Error('Bus not found');
        const current = snap.data();
        if (current.assignedDriverUid && current.assignedDriverUid !== user.uid) {
          throw new Error('Another driver currently has an active trip on this bus.');
        }
        tx.update(busRef, {
          assignedDriverUid: user.uid || '',
          driverName: user.name || 'Driver',
          activeTripId: tripId,
          status: 'STOPPED',
          lastLocationUpdate: serverTimestamp(),
        });
      });
      activeBusRef.current = selectedBus;
    } catch (err: any) {
      toast.dismiss(loadingToastId);
      setIsConnecting(false);
      toast.error('Cannot Start Trip', { description: err?.message || 'Bus lock failed' });
      return;
    }

    const id = navigator.geolocation.watchPosition(
      async (position) => {
        toast.dismiss(loadingToastId);
        setIsConnecting(false);
        setIsTripActive(true);

        const now = Date.now();
        if (now - lastWriteAtRef.current < GPS_THROTTLE_MS) return;
        const { latitude, longitude, speed } = position.coords;
        const last = lastPositionRef.current;
        if (last && Math.abs(last.lat - latitude) < 0.0001 && Math.abs(last.lng - longitude) < 0.0001 && now - lastWriteAtRef.current < 60000) return;
        lastWriteAtRef.current = now;
        lastPositionRef.current = { lat: latitude, lng: longitude };
        const currentSpeed = speed ?? 0;
        const isMoving = currentSpeed > 0.5;

        try {
          await updateDoc(doc(db, COLLECTIONS.BUSES, selectedBus.id), {
            currentLocation: {
              lat: latitude,
              lng: longitude,
            },
            speed: currentSpeed,
            status: isMoving ? 'MOVING' : 'STOPPED',
            lastLocationUpdate: serverTimestamp(),
          });
        } catch (error) {
          console.error('Firebase GPS update error:', error);
        }
      },
      (error) => {
        toast.dismiss(loadingToastId);
        setIsConnecting(false);
        setIsTripActive(false);
        void stopTripInternal(selectedBus);

        let errorMessage = 'Unknown GPS Error';
        switch (error.code) {
          case 1:
            errorMessage = 'Permission Denied. Please allow location access.';
            break;
          case 2:
            errorMessage = 'Position Unavailable. Check GPS signal.';
            break;
          case 3:
            errorMessage = 'GPS Timeout. Try again.';
            break;
        }
        toast.error('GPS Failed', { description: errorMessage });
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 10000,
      }
    );

    watchIdRef.current = id;
  };

  const handleBusSelect = (bus: BusData) => {
    setSelectedBus(bus);
    toast.success(`Selected ${bus.busNumber}`);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="py-4 px-6 border-b border-border/50 glass-panel">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-secondary/20 flex items-center justify-center glow-driver">
              <Bus className="w-5 h-5 text-secondary" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-foreground">
                DRIVER COMMAND CENTER
              </h1>
              <p className="text-xs text-muted-foreground">
                Driver: {user.name}
              </p>
            </div>
          </div>
          <button 
            onClick={onLogout}
            className="tactical-button-ghost text-sm"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="p-6 max-w-4xl mx-auto">
        {/* Security Warning for Mobile Testing */}
        {!window.isSecureContext && (
          <div className="mb-6 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-500 mt-0.5" />
            <div>
              <h3 className="font-bold text-yellow-500">Insecure Connection Detected</h3>
              <p className="text-sm text-muted-foreground">
                GPS will not work on <code>http://192.168...</code>. Please use <code>localhost</code> or set up HTTPS (ngrok).
              </p>
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* VIEW 1: BUS SELECTION */}
          {!selectedBus ? (
            <motion.div
              key="selection"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="text-center mb-8">
                <h2 className="font-display text-2xl font-bold mb-2">Select Your Vehicle</h2>
                <p className="text-muted-foreground">Choose the bus you are operating today</p>
              </div>

              {loading ? (
                <div className="flex justify-center p-12">
                  <Loader2 className="w-8 h-8 animate-spin text-secondary" />
                </div>
              ) : buses.length === 0 ? (
                <div className="text-center p-12 glass-card">
                  <p className="text-muted-foreground">No buses found in database.</p>
                </div>
              ) : (
                <div className="grid md:grid-cols-3 gap-6">
                  {buses.map((bus) => (
                    <motion.button
                      key={bus.id}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleBusSelect(bus)}
                      className="glass-card p-6 text-left hover:border-secondary/50 transition-colors group"
                    >
                      <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center mb-4 group-hover:bg-secondary/20 transition-colors">
                        <Bus className="w-6 h-6 text-secondary" />
                      </div>
                      <h3 className="font-display font-bold text-xl mb-1">{bus.busNumber}</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Current: {bus.route || 'Depot'}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-secondary font-medium uppercase tracking-wider">
                        Select Vehicle <CheckCircle className="w-3 h-3" />
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            /* VIEW 2: LIVE BEACON (Only visible after selection) */
            <motion.div
              key="beacon"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-md mx-auto"
            >
              {/* Bus Status Card */}
              <div className="glass-card rounded-2xl p-6 mb-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <span className="text-xs text-muted-foreground uppercase tracking-wider">Operating Vehicle</span>
                    <h2 className="font-display text-2xl font-bold text-secondary">{selectedBus.busNumber}</h2>
                  </div>
                  <button 
                    onClick={() => {
                      if(isTripActive) toggleTrip(); // Ensure tracking stops if switching
                      setSelectedBus(null);
                    }}
                    className="p-2 hover:bg-muted/20 rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Settings className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex items-center gap-3 mb-2">
                  <div className={`w-3 h-3 rounded-full ${isTripActive ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                  <span className="font-medium">
                    Status: {isTripActive ? 'Live Broadcasting' : 'Offline'}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {isTripActive ? 'GPS location is being shared with students.' : 'Start trip to enable location sharing.'}
                </p>
              </div>

              {/* Main Action Button */}
              <div className="glass-card rounded-2xl flex flex-col items-center justify-center p-12">
                <div className="flex items-center gap-3 mb-8">
                  <Navigation className="w-6 h-6 text-secondary" />
                  <h2 className="font-display text-xl font-bold">LIVE BEACON</h2>
                </div>
                
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={toggleTrip}
                  disabled={isConnecting}
                  className={`w-48 h-48 rounded-full flex flex-col items-center justify-center transition-all duration-300 relative ${
                    isTripActive 
                      ? 'bg-destructive/10 border-4 border-destructive text-destructive shadow-[0_0_30px_rgba(239,68,68,0.2)]' 
                      : 'bg-secondary/10 border-4 border-secondary text-secondary glow-driver'
                  }`}
                >
                  {isTripActive && (
                    <span className="absolute inset-0 rounded-full animate-ping bg-destructive/20" />
                  )}
                  
                  {isConnecting ? (
                    <>
                      <Loader2 className="w-12 h-12 mb-3 animate-spin" />
                      <span className="font-display font-bold text-lg tracking-widest">CONNECTING</span>
                    </>
                  ) : isTripActive ? (
                    <>
                      <Square className="w-12 h-12 mb-3 fill-current" />
                      <span className="font-display font-bold text-lg tracking-widest">STOP TRIP</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-12 h-12 mb-3 fill-current pl-1" />
                      <span className="font-display font-bold text-lg tracking-widest">START TRIP</span>
                    </>
                  )}
                </motion.button>
                
                {isTripActive && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-8 flex items-center gap-2 text-sm text-secondary"
                  >
                    <MapPin className="w-4 h-4 animate-bounce" />
                    Updating Location...
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default DriverDashboard;