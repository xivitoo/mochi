import { useCallback, useEffect, useRef, useState } from 'react';
import { BouquetStage } from './components/BouquetStage';
import { SealedLetterStage, StoryPhase } from './components/SealedLetterStage';
import { BouquetEngine } from './engine/bouquetEngine';

export default function App() {
  const [phase, setPhase] = useState<StoryPhase>('envelope');
  const engineRef = useRef<BouquetEngine | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  // Pre-build the 3D bouquet point cloud when idle so initial mobile render stays instant
  useEffect(() => {
    const buildEngine = () => {
      if (!engineRef.current) {
        engineRef.current = new BouquetEngine();
      }
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    let idleId: number | null = null;
    let timeoutId: number | null = null;

    if (win.requestIdleCallback) {
      idleId = win.requestIdleCallback(buildEngine, { timeout: 1200 });
    } else {
      timeoutId = window.setTimeout(buildEngine, 450);
    }

    return () => {
      if (idleId !== null && win.cancelIdleCallback) {
        win.cancelIdleCallback(idleId);
      }
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      clearTimers();
    };
  }, [clearTimers]);

  const handleProceedToBouquet = useCallback(() => {
    clearTimers();
    setPhase((current) => {
      if (current === 'departing' || current === 'bouquet') return current;
      return 'departing';
    });
    const tBouquet = window.setTimeout(() => {
      setPhase('bouquet');
    }, 850);
    timersRef.current.push(tBouquet);
  }, [clearTimers]);

  const handleOpenSeal = useCallback(() => {
    if (phase !== 'envelope') return;
    clearTimers();
    setPhase('opening');

    const tLetter = window.setTimeout(() => {
      setPhase('letter');
    }, 450);

    const tAutoDepart = window.setTimeout(() => {
      setPhase('departing');
      const tBouquet = window.setTimeout(() => {
        setPhase('bouquet');
      }, 850);
      timersRef.current.push(tBouquet);
    }, 4850);

    timersRef.current.push(tLetter, tAutoDepart);
  }, [phase, clearTimers]);

  const handleReplayLetter = useCallback(() => {
    clearTimers();
    setPhase('envelope');
  }, [clearTimers]);

  return (
    <main className="relative min-h-[100dvh] w-full overflow-hidden bg-[#050505]">
      <BouquetStage
        active={phase === 'bouquet'}
        engineRef={engineRef}
        onReplayLetter={handleReplayLetter}
      />

      <SealedLetterStage
        phase={phase}
        onOpenSeal={handleOpenSeal}
        onProceedToBouquet={handleProceedToBouquet}
      />
    </main>
  );
}
