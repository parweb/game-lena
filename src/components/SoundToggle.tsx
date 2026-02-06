import { useState, useEffect } from 'react';
import { isSoundMuted, setSoundMuted } from '../utils/sounds';

export function SoundToggle() {
  const [muted, setMuted] = useState(isSoundMuted);

  useEffect(() => {
    const handleChange = () => setMuted(isSoundMuted());
    window.addEventListener('soundMutedChanged', handleChange);
    return () => window.removeEventListener('soundMutedChanged', handleChange);
  }, []);

  const toggle = () => {
    setSoundMuted(!muted);
  };

  return (
    <button
      onClick={toggle}
      className="fixed bottom-6 right-6 z-50 bg-white/90 backdrop-blur-sm border-4 border-[#C06FF0] rounded-full w-16 h-16 flex items-center justify-center shadow-2xl transform hover:scale-110 transition-all active:scale-95"
      title={muted ? 'Activer le son' : 'Couper le son'}
      style={{ fontFamily: 'Fredoka, cursive' }}
    >
      <span className="text-3xl">{muted ? '🔇' : '🔊'}</span>
    </button>
  );
}
