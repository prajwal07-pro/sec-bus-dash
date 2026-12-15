import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, CheckCircle, AlertCircle, Loader2, ScanFace } from 'lucide-react';
import { UserRole } from '@/types/registration';
import * as faceapi from 'face-api.js';

interface BiometricCaptureProps {
  role: UserRole;
  onCapture: (faceVector: number[]) => void;
  capturedVector: number[] | null;
}

const BiometricCapture = ({ role, onCapture, capturedVector }: BiometricCaptureProps) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [faceDetected, setFaceDetected] = useState(false);
  
  const accentColor = role === 'guard' ? 'guard' : 'secondary';
  const glowClass = role === 'guard' ? 'glow-guard' : 'glow-driver';

  // Load face-api models
  useEffect(() => {
    const loadModels = async () => {
      try {
        const MODEL_URL = '/models';
        await Promise.all([
          faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        ]);
        setIsModelLoaded(true);
      } catch (err) {
        console.error('Error loading models:', err);
        setError('Failed to load face detection models');
      }
    };
    loadModels();
  }, []);

  const [stream, setStream] = useState<MediaStream | null>(null);

  // Start camera stream
  const startCamera = async () => {
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 }
      });
      streamRef.current = newStream;
      setStream(newStream);
      setIsStreaming(true);
      setError(null);
    } catch (err) {
      console.error('Camera error:', err);
      setError('Unable to access camera. Please grant permission.');
    }
  };

  // Attach stream when video element is ready
  const videoCallbackRef = useCallback((node: HTMLVideoElement | null) => {
    if (node && stream) {
      node.srcObject = stream;
    }
    videoRef.current = node;
  }, [stream]);

  // Stop camera stream safely using ref
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setStream(null);
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
  }, []);

  // Detect face and extract descriptor
  const captureFace = useCallback(async () => {
    if (!videoRef.current || !isModelLoaded) return;
    
    setIsScanning(true);
    setFaceDetected(false);
    
    try {
      console.log('Capturing face...');
      const detection = await faceapi
        .detectSingleFace(videoRef.current, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.4 }))
        .withFaceLandmarks()
        .withFaceDescriptor();
      
      console.log('Detection result:', detection ? 'Face found' : 'No face');
      
      if (detection) {
        setFaceDetected(true);
        const faceVector = Array.from(detection.descriptor);
        
        // Draw face outline on canvas
        if (canvasRef.current && videoRef.current) {
          const displaySize = { 
            width: videoRef.current.videoWidth || 640, 
            height: videoRef.current.videoHeight || 480 
          };
          faceapi.matchDimensions(canvasRef.current, displaySize);
          const resizedDetection = faceapi.resizeResults(detection, displaySize);
          canvasRef.current.getContext('2d')?.clearRect(0, 0, displaySize.width, displaySize.height);
          faceapi.draw.drawDetections(canvasRef.current, resizedDetection);
          faceapi.draw.drawFaceLandmarks(canvasRef.current, resizedDetection);
        }
        
        // Delay to show the detection, then save
        timeoutRef.current = setTimeout(() => {
          onCapture(faceVector);
          stopCamera();
          setIsScanning(false);
        }, 1500);
      } else {
        setError('Face detection failed. Position your face clearly in the circle and try again.');
        setIsScanning(false);
      }
    } catch (err) {
      console.error('Face detection error:', err);
      setError('Face detection failed. Please try again.');
      setIsScanning(false);
    }
  }, [isModelLoaded, onCapture, stopCamera]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      stopCamera();
    };
  }, [stopCamera]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="w-full max-w-lg mx-auto"
    >
      <div className="text-center mb-10">
        <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
          BIOMETRIC CAPTURE
        </h2>
        <p className="text-muted-foreground text-lg">
          Position your face in the center for facial recognition
        </p>
      </div>

      <div className="glass-card rounded-2xl p-8">
        {/* Camera Container */}
        <div className="relative mx-auto w-72 h-72 mb-8">
          {/* Outer ring */}
          <div className={`absolute inset-0 rounded-full border-4 ${
            capturedVector 
              ? 'border-green-500' 
              : faceDetected 
                ? 'border-primary'
                : 'border-muted-foreground/30'
          } ${isScanning ? 'animate-pulse' : ''}`}>
            <div className={`absolute inset-2 rounded-full border-2 border-dashed ${
              capturedVector 
                ? 'border-green-500/50' 
                : 'border-primary/50'
            } ${isScanning ? 'biometric-ring' : ''}`} />
          </div>

          {/* Video/Capture area */}
          <div className="absolute inset-4 rounded-full overflow-hidden bg-muted/50">
            <AnimatePresence mode="wait">
              {capturedVector ? (
                <motion.div
                  key="success"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="w-full h-full flex items-center justify-center bg-green-500/20"
                >
                  <CheckCircle className="w-20 h-20 text-green-500" />
                </motion.div>
              ) : isStreaming ? (
                <motion.div
                  key="streaming"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="relative w-full h-full"
                >
                  <video
                    ref={videoCallbackRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover -scale-x-100"
                  />
                  <canvas
                    ref={canvasRef}
                    className="absolute inset-0 w-full h-full -scale-x-100"
                  />
                  {isScanning && (
                    <div className="scan-line" />
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="w-full h-full flex items-center justify-center"
                >
                  <ScanFace className={`w-16 h-16 text-${accentColor}/50`} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Glow effect when captured */}
          {capturedVector && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 rounded-full"
              style={{ boxShadow: '0 0 40px rgba(34, 197, 94, 0.5)' }}
            />
          )}
        </div>

        {/* Error message */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex items-center gap-2 text-destructive text-sm mb-4 justify-center"
            >
              <AlertCircle className="w-4 h-4" />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Status */}
        <div className="text-center mb-6">
          {!isModelLoaded ? (
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading face detection models...
            </div>
          ) : capturedVector ? (
            <div className="flex items-center justify-center gap-2 text-green-500">
              <CheckCircle className="w-4 h-4" />
              Face vector captured successfully!
            </div>
          ) : isScanning ? (
            <div className={`flex items-center justify-center gap-2 text-${accentColor}`}>
              <Loader2 className="w-4 h-4 animate-spin" />
              Scanning facial landmarks...
            </div>
          ) : isStreaming ? (
            <p className="text-muted-foreground">
              Position your face and click capture
            </p>
          ) : (
            <p className="text-muted-foreground">
              Click to activate camera
            </p>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex justify-center gap-4">
          {!capturedVector && (
            <>
              {!isStreaming ? (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={startCamera}
                  disabled={!isModelLoaded}
                  className={`tactical-button-primary flex items-center gap-2 ${!isModelLoaded ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <Camera className="w-4 h-4" />
                  Activate Camera
                </motion.button>
              ) : (
                <>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={captureFace}
                    disabled={isScanning}
                    className={`tactical-button-primary flex items-center gap-2 ${isScanning ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <ScanFace className="w-4 h-4" />
                    {isScanning ? 'Scanning...' : 'Capture Face'}
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={stopCamera}
                    className="tactical-button-ghost"
                  >
                    Cancel
                  </motion.button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default BiometricCapture;
