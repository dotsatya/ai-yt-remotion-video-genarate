import React from 'react';
import { 
  AbsoluteFill, 
  interpolate, 
  spring, 
  useCurrentFrame, 
  useVideoConfig, 
  Sequence 
} from 'remotion';

// --- Constants ---
const COLORS = {
  background: '#0F172A',
  androidGreen: '#3DDC84',
  playBlue: '#4285F4',
  playRed: '#EA4335',
  playYellow: '#FBBC04',
  playGreen: '#34A853',
  text: '#F8FAFC',
  textSecondary: '#94A3B8',
  apkColor: '#64748B',
  aabColor: '#3DDC84',
};

// --- Components ---

const GooglePlayIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M3,20.5V3.5C3,2.9 3.5,2.4 4.1,2.5L12.5,10.9L16.2,7.2L4.1,0.2C3.5,-0.1 2.8,0 2.4,0.4C2.1,0.7 2,1.1 2,1.5V22.5C2,22.9 2.1,23.3 2.4,23.6C2.8,24 3.5,24.1 4.1,23.8L16.2,16.8L12.5,13.1L3,22.6" fill={COLORS.playBlue} />
    <path d="M22.5,10.9L18.8,8.8L14.7,12.9L18.8,17L22.5,14.9C23.1,14.6 23.5,13.9 23.5,12.9C23.5,11.9 23.1,11.2 22.5,10.9Z" fill={COLORS.playYellow} />
    <path d="M16.2,7.2L12.5,10.9L3,1.4C3,1.4 3,1.4 3,1.5V1.5C3,1.6 3,1.7 3.1,1.8L16.2,7.2Z" fill={COLORS.playGreen} />
    <path d="M16.2,16.8L3.1,22.2C3,22.3 3,22.4 3,22.5V22.5C3,22.6 3,22.6 3,22.6L12.5,13.1L16.2,16.8Z" fill={COLORS.playRed} />
  </svg>
);

const PhoneIcon: React.FC<{ size: number; label: string; progress: number }> = ({ size, label, progress }) => {
  return (
    <div style={{
      width: size,
      height: size * 1.8,
      border: `4px solid ${COLORS.textSecondary}`,
      borderRadius: size * 0.15,
      position: 'relative',
      backgroundColor: '#1E293B',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden'
    }}>
      <div style={{
        width: '20%',
        height: '4%',
        backgroundColor: COLORS.textSecondary,
        borderRadius: 10,
        position: 'absolute',
        top: '5%'
      }} />
      <div style={{
        color: COLORS.textSecondary,
        fontSize: 16,
        fontWeight: 'bold',
        textAlign: 'center'
      }}>
        {label}
      </div>
      <div style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        width: '100%',
        height: `${progress * 100}%`,
        backgroundColor: COLORS.androidGreen,
        opacity: 0.3,
        transition: 'height 0.1s ease-out'
      }} />
    </div>
  );
};

const FileIcon: React.FC<{ type: 'apk' | 'aab'; scale: number }> = ({ type, scale }) => {
  const color = type === 'apk' ? COLORS.apkColor : COLORS.aabColor;
  return (
    <div style={{
      width: 120,
      height: 160,
      backgroundColor: color,
      borderRadius: 8,
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      transform: `scale(${scale})`,
      boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
      borderTopRightRadius: 40
    }}>
      <div style={{
        position: 'absolute',
        top: 0,
        right: 0,
        width: 40,
        height: 40,
        backgroundColor: 'rgba(0,0,0,0.2)',
        borderBottomLeftRadius: 8
      }} />
      <div style={{
        color: 'white',
        fontWeight: 'bold',
        fontSize: 32
      }}>
        .{type.toUpperCase()}
      </div>
    </div>
  );
};

export const GeneratedScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const springConfig = { damping: 12, stiffness: 100 };
  
  // Animations timings
  const introStart = 0;
  const comparisonStart = 15;
  const playStoreStart = 120;
  const deliveryStart = 180;

  // Transition Values
  const apkOpacity = interpolate(frame, [comparisonStart, comparisonStart + 30, 90, 110], [0, 1, 1, 0], { extrapolateRight: 'clamp' });
  const aabOpacity = interpolate(frame, [comparisonStart + 10, comparisonStart + 40], [0, 1], { extrapolateRight: 'clamp' });
  const aabX = interpolate(frame, [90, 120], [0, -350], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  
  const playStoreScale = spring({
    frame: frame - playStoreStart,
    fps,
    config: springConfig,
  });

  const deliveryProgress = interpolate(frame, [deliveryStart, deliveryStart + 150], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.background, color: COLORS.text, fontFamily: 'sans-serif' }}>
      {/* Background Grid */}
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: `radial-gradient(circle, ${COLORS.textSecondary}11 1px, transparent 1px)`,
        backgroundSize: '40px 40px',
      }} />

      {/* Title Section */}
      <Sequence from={0} durationInFrames={fps * 4}>
        <div style={{
          position: 'absolute',
          top: 100,
          width: '100%',
          textAlign: 'center',
          fontSize: 60,
          fontWeight: 'bold'
        }}>
          Optimize Your Build
        </div>
      </Sequence>

      {/* Comparison Section: APK vs AAB */}
      <Sequence from={comparisonStart}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          gap: 100, 
          height: '100%',
          transform: `translateX(${aabX}px)`
        }}>
          <div style={{ opacity: apkOpacity, textAlign: 'center' }}>
            <FileIcon type="apk" scale={1} />
            <div style={{ marginTop: 20, color: COLORS.apkColor }}>Universal APK<br/>(Heavy)</div>
          </div>
          
          <div style={{ opacity: aabOpacity, textAlign: 'center' }}>
            <FileIcon type="aab" scale={1.2} />
            <div style={{ marginTop: 20, color: COLORS.aabColor }}>App Bundle<br/>(Smart)</div>
          </div>
        </div>
      </Sequence>

      {/* Play Store & Dynamic Delivery */}
      <Sequence from={playStoreStart}>
        <div style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: `translate(-50%, -50%) scale(${playStoreScale})`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}>
          <GooglePlayIcon size={200} />
          <div style={{
            marginTop: 20,
            fontSize: 28,
            fontWeight: 'bold',
            color: COLORS.playBlue,
            width: 400,
            textAlign: 'center'
          }}>
            Google Play Dynamic Delivery
          </div>
        </div>
      </Sequence>

      {/* Devices and Distribution */}
      <Sequence from={deliveryStart}>
        <div style={{
          position: 'absolute',
          right: 150,
          top: 0,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-around',
          padding: '100px 0'
        }}>
          {['v8a ARM', 'v7a ARM', 'x86_64'].map((arch, i) => {
            const delay = i * 15;
            const deviceProgress = interpolate(frame - deliveryStart - delay, [0, 60], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            
            return (
              <div key={arch} style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
                {/* Delivery Line Animation */}
                <div style={{
                  width: 300,
                  height: 2,
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    position: 'absolute',
                    left: `${(deviceProgress * 100) - 20}%`,
                    width: 40,
                    height: 20,
                    backgroundColor: COLORS.androidGreen,
                    top: -9,
                    borderRadius: 4,
                    boxShadow: `0 0 10px ${COLORS.androidGreen}`
                  }} />
                </div>
                
                <div style={{ 
                  transform: `scale(${interpolate(deviceProgress, [0.8, 1], [1, 1.05], { extrapolateRight: 'clamp' })})`,
                  opacity: interpolate(frame - deliveryStart, [0, 30], [0, 1])
                }}>
                  <PhoneIcon 
                    size={100} 
                    label={arch} 
                    progress={deviceProgress} 
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Sequence>

      {/* Bottom Text Overlay */}
      <Sequence from={180}>
        <div style={{
          position: 'absolute',
          bottom: 80,
          left: '50%',
          transform: 'translateX(-50%)',
          textAlign: 'center',
          width: '80%'
        }}>
          <div style={{
            fontSize: 32,
            fontWeight: 'bold',
            color: COLORS.androidGreen,
            opacity: interpolate(frame, [180, 210], [0, 1])
          }}>
             Reduces Download Size by ~35%
          </div>
          <div style={{
            fontSize: 20,
            color: COLORS.textSecondary,
            marginTop: 10,
            opacity: interpolate(frame, [210, 240], [0, 1])
          }}>
            Only serves the specific code and assets for the user's device
          </div>
        </div>
      </Sequence>

      {/* Floating Blobs for Visual Interest */}
      <div style={{
        position: 'absolute',
        top: -100,
        left: -100,
        width: 400,
        height: 400,
        backgroundColor: COLORS.playBlue,
        filter: 'blur(150px)',
        opacity: 0.15,
        borderRadius: '50%',
        transform: `translate(${Math.sin(frame / 60) * 50}px, ${Math.cos(frame / 60) * 50}px)`
      }} />

      <div style={{
        position: 'absolute',
        bottom: -100,
        right: -100,
        width: 400,
        height: 400,
        backgroundColor: COLORS.androidGreen,
        filter: 'blur(150px)',
        opacity: 0.15,
        borderRadius: '50%',
        transform: `translate(${Math.cos(frame / 60) * 50}px, ${Math.sin(frame / 60) * 50}px)`
      }} />
    </AbsoluteFill>
  );
};
