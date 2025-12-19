'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Webcam from 'react-webcam';
import { toPng } from 'html-to-image';
import { Download, RotateCcw, Camera } from 'lucide-react';
import {
  CatImage,
  DogImage,
  RabbitImage,
  BearImage,
  PetPeekImage,
  PetOnHeadImage,
  PetBottomImage,
} from '@/components/PetSVGs';

type PetType = 'cat' | 'dog' | 'rabbit' | 'bear';
type View = 'landing' | 'petStore' | 'camera' | 'results';

interface PetOption {
  id: PetType;
  name: string;
  component: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
}

const pets: PetOption[] = [
  { id: 'cat', name: 'Cat', component: CatImage },
  { id: 'dog', name: 'Dog', component: DogImage },
  { id: 'rabbit', name: 'Rabbit', component: RabbitImage },
  { id: 'bear', name: 'Bear', component: BearImage },
];

export default function Home() {
  const [currentView, setCurrentView] = useState<View>('landing');
  const [selectedPet, setSelectedPet] = useState<PetType | null>(null);
  const [photos, setPhotos] = useState<Array<{ image: string; petPosition: 'center' | 'peek' | 'head' | 'bottom' }>>([]);
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [countdownNumber, setCountdownNumber] = useState(3);
  const [flashActive, setFlashActive] = useState(false);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [petPosition, setPetPosition] = useState<'center' | 'peek' | 'head' | 'bottom'>('center');

  const webcamRef = useRef<Webcam>(null);
  const photoContainerRef = useRef<HTMLDivElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const photoIndexRef = useRef(0);
  const isTakingPhotosRef = useRef(false);

  const capturePhoto = useCallback(async () => {
    if (cameraContainerRef.current && selectedPet && webcamRef.current) {
      try {
        // Get webcam screenshot first
        const webcamImageSrc = webcamRef.current.getScreenshot();
        if (!webcamImageSrc) return;

        // Get pet image path
        const petImagePath = `/images/${selectedPet}.png`;
        
        // Load webcam image first to get its natural dimensions
        const webcamImg = new Image();
        await new Promise((resolve, reject) => {
          webcamImg.onload = resolve;
          webcamImg.onerror = reject;
          webcamImg.src = webcamImageSrc;
        });

        // Get container dimensions
        const container = cameraContainerRef.current;
        const containerRect = container.getBoundingClientRect();
        
        // Calculate aspect ratio of webcam image
        const webcamAspectRatio = webcamImg.width / webcamImg.height;
        const containerAspectRatio = containerRect.width / containerRect.height;
        
        // Determine final dimensions maintaining webcam aspect ratio
        let finalWidth: number;
        let finalHeight: number;
        const pixelRatio = 2; // Higher resolution
        
        if (webcamAspectRatio > containerAspectRatio) {
          // Webcam is wider - fit to width
          finalWidth = containerRect.width * pixelRatio;
          finalHeight = (containerRect.width / webcamAspectRatio) * pixelRatio;
        } else {
          // Webcam is taller - fit to height
          finalHeight = containerRect.height * pixelRatio;
          finalWidth = (containerRect.height * webcamAspectRatio) * pixelRatio;
        }
        
        // Create canvas with correct aspect ratio
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { alpha: true, willReadFrequently: false });
        if (!ctx) return;

        canvas.width = finalWidth;
        canvas.height = finalHeight;

        // Fill canvas with black background (matching camera view)
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw webcam image maintaining aspect ratio (centered)
        const drawX = (canvas.width - finalWidth) / 2;
        const drawY = (canvas.height - finalHeight) / 2;
        ctx.filter = 'grayscale(100%)';
        ctx.drawImage(webcamImg, drawX, drawY, finalWidth, finalHeight);
        ctx.filter = 'none';

        // Load pet image with proper CORS handling
        const petImg = new Image();
        // Don't set crossOrigin for same-origin images (public folder)
        await new Promise((resolve, reject) => {
          petImg.onload = () => {
            // Verify image loaded correctly
            if (petImg.complete && petImg.naturalWidth > 0) {
              resolve(petImg);
            } else {
              reject(new Error('Pet image failed to load'));
            }
          };
          petImg.onerror = (err) => {
            console.error('Error loading pet image:', err);
            reject(err);
          };
          petImg.src = petImagePath;
        });

        // Calculate pet position and size based on petPosition (relative to final dimensions)
        const petSize = 150 * pixelRatio;
        let petX = 0;
        let petY = 0;
        let scale = 1;
        let rotation = 0;

        switch (petPosition) {
          case 'peek':
            petX = finalWidth - (finalWidth * 0.1) - petSize * 0.8;
            petY = finalHeight * 0.2;
            scale = 0.8;
            rotation = -15;
            break;
          case 'head':
            petX = (finalWidth / 2) - (petSize * 0.6 / 2);
            petY = finalHeight * 0.1;
            scale = 0.6;
            rotation = -5;
            break;
          case 'bottom':
            petX = (finalWidth / 2) - (petSize / 2);
            petY = finalHeight - (finalHeight * 0.15) - petSize;
            scale = 1;
            rotation = 0;
            break;
          default: // center
            petX = (finalWidth / 2) - (petSize / 2);
            petY = (finalHeight / 2) - (petSize / 2);
            scale = 1;
            rotation = 0;
        }

        // Draw pet image with transformations (preserve transparency)
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        // Use destination-over to ensure transparency is preserved
        // This will only draw non-transparent pixels
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1.0;
        
        // Create a temporary canvas to handle transparency properly
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d', { alpha: true });
        if (tempCtx) {
          tempCanvas.width = petImg.naturalWidth || petSize;
          tempCanvas.height = petImg.naturalHeight || petSize;
          // Draw the pet image to temp canvas (preserves alpha)
          tempCtx.drawImage(petImg, 0, 0);
          
          // Now draw from temp canvas to main canvas with transformations
          ctx.translate(petX + (petSize * scale) / 2, petY + (petSize * scale) / 2);
          ctx.rotate((rotation * Math.PI) / 180);
          ctx.scale(scale, scale);
          ctx.drawImage(
            tempCanvas,
            -petSize / 2,
            -petSize / 2,
            petSize,
            petSize
          );
        } else {
          // Fallback to direct drawing
          ctx.translate(petX + (petSize * scale) / 2, petY + (petSize * scale) / 2);
          ctx.rotate((rotation * Math.PI) / 180);
          ctx.scale(scale, scale);
          ctx.drawImage(
            petImg,
            -petSize / 2,
            -petSize / 2,
            petSize,
            petSize
          );
        }
        ctx.restore();

        // Convert canvas to data URL
        const dataUrl = canvas.toDataURL('image/png', 1.0);
        setPhotos((prev) => [...prev, { image: dataUrl, petPosition }]);
      } catch (error) {
        console.error('Error capturing photo:', error);
        // Fallback to webcam only
        if (webcamRef.current) {
          const imageSrc = webcamRef.current.getScreenshot();
          if (imageSrc) {
            setPhotos((prev) => [...prev, { image: imageSrc, petPosition }]);
          }
        }
      }
    }
  }, [selectedPet, petPosition]);

  const startPhotoSession = useCallback(async () => {
    // Prevent multiple simultaneous sessions
    if (isTakingPhotosRef.current) {
      return;
    }

    // Reset if needed
    if (photoIndexRef.current >= 3) {
      setCurrentView('results');
      isTakingPhotosRef.current = false;
      return;
    }

    // Set pet position for this photo based on current index
    const positions: Array<'center' | 'peek' | 'head' | 'bottom'> = ['center', 'peek', 'head', 'bottom'];
    const currentPosition = positions[photoIndexRef.current % 4];
    setPetPosition(currentPosition);

    isTakingPhotosRef.current = true;
    setIsCountingDown(true);
    setCountdownNumber(3);

    // Countdown animation
    for (let i = 3; i > 0; i--) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setCountdownNumber(i - 1);
    }

    setIsCountingDown(false);
    
    // Flash effect
    setFlashActive(true);
    setTimeout(() => setFlashActive(false), 200);

    // Capture photo
    setTimeout(async () => {
      // Capture with current pet position (set at start of session)
      await capturePhoto();
      
      // Update both ref and state
      photoIndexRef.current += 1;
      const newIndex = photoIndexRef.current;
      setCurrentPhotoIndex(newIndex);

      // Continue to next photo or finish
      if (newIndex < 3) {
        isTakingPhotosRef.current = false;
        setTimeout(() => startPhotoSession(), 1000);
      } else {
        isTakingPhotosRef.current = false;
        setTimeout(() => setCurrentView('results'), 500);
      }
    }, 100);
  }, [capturePhoto]);

  const handleStart = () => {
    setCurrentView('petStore');
  };

  const handlePetSelect = (pet: PetType) => {
    setSelectedPet(pet);
  };

  const handleConfirm = () => {
    if (selectedPet) {
      setCurrentView('camera');
      setCurrentPhotoIndex(0);
      photoIndexRef.current = 0;
      isTakingPhotosRef.current = false;
      setPhotos([]);
      setPetPosition('center');
      setTimeout(() => startPhotoSession(), 1000);
    }
  };

  const handleRetake = () => {
    setCurrentView('landing');
    setSelectedPet(null);
    setPhotos([]);
    setCurrentPhotoIndex(0);
    photoIndexRef.current = 0;
    isTakingPhotosRef.current = false;
    setPetPosition('center');
  };

  const handleDownload = async () => {
    if (photoContainerRef.current) {
      try {
        const dataUrl = await toPng(photoContainerRef.current, {
          quality: 1.0,
          pixelRatio: 2,
        });
        const link = document.createElement('a');
        link.download = 'pet-booth-strip.png';
        link.href = dataUrl;
        link.click();
      } catch (error) {
        console.error('Error downloading image:', error);
      }
    }
  };

  const renderPetOverlay = () => {
    if (!selectedPet) return null;

    const baseStyle: React.CSSProperties = {
      position: 'absolute',
      width: '150px',
      height: '150px',
      color: '#000',
      pointerEvents: 'none',
      zIndex: 10,
      backgroundColor: 'transparent',
      background: 'transparent',
    };

    switch (petPosition) {
      case 'peek':
        return (
          <PetPeekImage
            pet={selectedPet}
            style={{
              ...baseStyle,
              top: '20%',
              right: '10%',
            }}
          />
        );
      case 'head':
        return (
          <PetOnHeadImage
            pet={selectedPet}
            style={{
              ...baseStyle,
              top: '10%',
              left: '50%',
              transform: 'translateX(-50%) rotate(-5deg)',
            }}
          />
        );
      case 'bottom':
        return (
          <PetBottomImage
            pet={selectedPet}
            style={{
              ...baseStyle,
              bottom: '15%',
              left: '50%',
              transform: 'translateX(-50%)',
            }}
          />
        );
      default:
        const PetComponent = pets.find((p) => p.id === selectedPet)?.component || CatImage;
        return (
          <PetComponent
            style={{
              ...baseStyle,
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
            }}
          />
        );
    }
  };

  return (
    <main className="min-h-screen bg-white text-black flex items-center justify-center relative overflow-hidden">
      {/* Landing View */}
      <AnimatePresence mode="wait">
        {currentView === 'landing' && (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center min-h-screen w-full relative z-10"
          >
            {/* Background Pet Illustrations - Fill entire screen with floating pets */}
            <div className="absolute inset-0 overflow-hidden opacity-5 pointer-events-none">
              <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-8 md:gap-12 lg:gap-16 w-full h-full p-8">
                {Array.from({ length: 48 }).map((_, index) => {
                  const pets = [
                    { component: CatImage, delay: 0 },
                    { component: DogImage, delay: 0.5 },
                    { component: RabbitImage, delay: 1 },
                    { component: BearImage, delay: 1.5 },
                  ];
                  const pet = pets[index % 4];
                  const PetComponent = pet.component;
                  const animationDelay = pet.delay + (index % 4) * 0.2;
                  
                  return (
                    <motion.div
                      key={index}
                      animate={{ 
                        y: [0, -15, 0],
                      }}
                      transition={{ 
                        duration: 3 + (index % 3),
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: animationDelay
                      }}
                      className="flex items-center justify-center"
                    >
                      <PetComponent className="w-20 h-20 md:w-24 md:h-24 lg:w-28 lg:h-28" />
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Main Title */}
            <motion.h1
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-8xl md:text-9xl font-bold mb-4 tracking-tight"
            >
              Pawlaroid
            </motion.h1>

            {/* Subheader */}
            <motion.p
              initial={{ y: -10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="text-xl md:text-2xl mb-12 text-gray-700 font-medium"
            >
              Online photo booth with virtual pets
            </motion.p>

            {/* Start Button - Cute and rounded */}
            <motion.button
              initial={{ y: 20, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleStart}
              className="px-16 py-6 bg-black text-white border-4 border-black font-semibold text-2xl hover:bg-white hover:text-black transition-all duration-200 cursor-pointer rounded-lg shadow-lg"
            >
              Start
            </motion.button>
          </motion.div>
        )}

        {/* Pet Store Modal */}
        {currentView === 'petStore' && (
          <motion.div
            key="petStore"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setCurrentView('landing');
              }
            }}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white border-4 border-black p-8 max-w-2xl w-full"
            >
              <h2 className="text-4xl font-bold mb-8 text-center">Pet Store</h2>
              
              <div className="grid grid-cols-2 gap-6 mb-8">
                {pets.map((pet) => {
                  const PetComponent = pet.component;
                  const isSelected = selectedPet === pet.id;
                  
                  return (
                    <motion.button
                      key={pet.id}
                      onClick={() => handlePetSelect(pet.id)}
                      className={`p-6 border-4 transition-all ${
                        isSelected
                          ? 'border-black bg-black text-white'
                          : 'border-black bg-white text-black hover:bg-gray-100'
                      }`}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <PetComponent className="w-24 h-24 mx-auto mb-4" />
                      <p className="text-lg font-semibold">{pet.name}</p>
                    </motion.button>
                  );
                })}
              </div>

              <div className="flex gap-4 justify-end">
                <button
                  onClick={() => setCurrentView('landing')}
                  className="px-6 py-3 border-4 border-black bg-white text-black font-semibold hover:bg-gray-100 transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={!selectedPet}
                  className={`px-6 py-3 border-4 border-black font-semibold transition-colors ${
                    selectedPet
                      ? 'bg-black text-white hover:bg-gray-800 cursor-pointer'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  Confirm
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Camera View */}
        {currentView === 'camera' && (
          <motion.div
            key="camera"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black flex flex-col items-center justify-center z-50"
          >
            <div 
              ref={cameraContainerRef}
              className="relative w-full h-full flex items-center justify-center"
            >
              <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                className="w-full h-full object-cover grayscale"
                videoConstraints={{
                  facingMode: 'user',
                }}
              />
              
              {/* Pet Overlay */}
              {renderPetOverlay()}

              {/* Countdown Overlay */}
              {isCountingDown && (
                <motion.div
                  data-hide-on-capture
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 z-20"
                >
                  <motion.div
                    key={countdownNumber}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="text-white text-9xl font-bold"
                  >
                    {countdownNumber > 0 ? countdownNumber : '📸'}
                  </motion.div>
                </motion.div>
              )}

              {/* Flash Effect */}
              {flashActive && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-white z-30 pointer-events-none"
                />
              )}

              {/* Progress Indicator */}
              <div 
                data-hide-on-capture
                className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-20"
              >
                <div className="flex gap-2">
                  {[0, 1, 2].map((index) => (
                    <div
                      key={index}
                      className={`w-3 h-3 border-2 border-white ${
                        index < currentPhotoIndex ? 'bg-white' : 'bg-transparent'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Results View */}
        {currentView === 'results' && (
          <motion.div
            key="results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-screen w-full flex flex-col items-center justify-center p-4 overflow-hidden"
          >
            <h2 className="text-2xl md:text-3xl font-bold mb-4">Your Pet Booth Photos</h2>
            
            {/* Photostrip with connected borders */}
            <div 
              className="border-4 border-black bg-white p-4 inline-block"
              style={{ 
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                ref={photoContainerRef}
                className="flex flex-col bg-white"
                style={{ width: '280px' }}
              >
                {photos.map((photo, index) => (
                  <div
                    key={index}
                    className="relative"
                    style={{ 
                      width: '100%',
                      borderLeft: '8px solid black',
                      borderRight: '8px solid black',
                      borderTop: index === 0 ? '8px solid black' : 'none',
                      borderBottom: index === photos.length - 1 ? '8px solid black' : 'none',
                      backgroundColor: 'black',
                      padding: '4px',
                    }}
                  >
                    <motion.img
                      src={photo.image}
                      alt={`Photo ${index + 1}`}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="grayscale w-full"
                      style={{ 
                        filter: 'grayscale(100%)',
                        width: '100%',
                        height: 'auto',
                        display: 'block',
                        objectFit: 'cover',
                        aspectRatio: '4/3',
                        backgroundColor: 'transparent',
                        background: 'transparent',
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-4 mt-4">
              <button
                onClick={handleRetake}
                className="px-6 py-3 border-4 border-black bg-white text-black font-semibold hover:bg-gray-100 transition-colors flex items-center gap-2 text-sm md:text-base"
              >
                <RotateCcw size={18} />
                Retake
              </button>
              <button
                onClick={handleDownload}
                className="px-6 py-3 border-4 border-black bg-black text-white font-semibold hover:bg-gray-800 transition-colors flex items-center gap-2 text-sm md:text-base"
              >
                <Download size={18} />
                Download Strip
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

