import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface AnimatedMemberCounterProps {
  targetCount: number;
}

export const AnimatedMemberCounter: React.FC<AnimatedMemberCounterProps> = ({ targetCount }) => {
  const [count, setCount] = useState(0);
  const [hasTriggered, setHasTriggered] = useState(false);
  const [isJustJoined, setIsJustJoined] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && !hasTriggered) {
          setHasTriggered(true);
        }
      },
      { threshold: 0.1 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      if (containerRef.current) {
        observer.unobserve(containerRef.current);
      }
    };
  }, [hasTriggered]);

  useEffect(() => {
    if (!hasTriggered) return;

    let start = 0;
    // We count up to targetCount - 1, wait, and then add +1 to hit targetCount
    const end = targetCount - 1;
    const duration = 1200; // milliseconds
    const startTime = performance.now();

    let animationFrameId: number;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // quadOut easing for smooth deceleration
      const ease = 1 - (1 - progress) * (1 - progress);
      const currentCount = Math.floor(ease * end);
      
      setCount(currentCount);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate);
      } else {
        setCount(end);
        
        // Wait 800ms to simulate the "+1 member just joined" effect
        setTimeout(() => {
          setCount(targetCount);
          setIsJustJoined(true);
          
          // Keep the message visible for 2.5s before fading it out
          setTimeout(() => {
            setIsJustJoined(false);
          }, 2500);
        }, 800);
      }
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [hasTriggered, targetCount]);

  return (
    <div 
      ref={containerRef}
      className="font-oswald text-[10px] md:text-[11px] text-green-500 border border-green-500/30 px-3 py-1.5 rounded-full uppercase tracking-widest bg-black mb-5 w-fit flex items-center justify-center relative select-none"
    >
      <span className="w-2 h-2 inline-block bg-green-500 rounded-full mr-2 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>
      <span>{count} MEMBROS</span>
      
      <AnimatePresence>
        {isJustJoined && (
          <motion.span
            initial={{ opacity: 0, y: 10, scale: 0.8 }}
            animate={{ opacity: 1, y: -15, scale: 1.1 }}
            exit={{ opacity: 0, y: -30, scale: 0.9 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="absolute bg-green-500 text-black text-[9px] font-alfa px-1.5 py-0.5 rounded shadow-[0_0_8px_rgba(34,197,94,0.4)] tracking-normal normal-case pointer-events-none whitespace-nowrap"
            style={{ top: '-10px', right: '-15px' }}
          >
            +1 novo!
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
};
