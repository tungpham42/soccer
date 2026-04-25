// SoccerGame.tsx
import React, { useEffect, useRef } from 'react';
import { GameEngine } from './GameEngine';
import { InputState } from './types';

const SoccerGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const inputs = useRef<InputState>({
    up: false, down: false, left: false, right: false
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const engine = new GameEngine();
    let animationFrameId: number;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch(e.key.toLowerCase()) {
        case 'w': inputs.current.up = true; break;
        case 's': inputs.current.down = true; break;
        case 'a': inputs.current.left = true; break;
        case 'd': inputs.current.right = true; break;
        // Discrete Actions fired directly:
        case 'shift': engine.switchPlayer(); break;
        case ' ': engine.kickBall(); break; // Spacebar
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      switch(e.key.toLowerCase()) {
        case 'w': inputs.current.up = false; break;
        case 's': inputs.current.down = false; break;
        case 'a': inputs.current.left = false; break;
        case 'd': inputs.current.right = false; break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const render = () => {
      engine.update(inputs.current);
      engine.draw(ctx);
      animationFrameId = requestAnimationFrame(render);
    };
    render();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: '20px' }}>
      <canvas 
        ref={canvasRef} 
        width={800} 
        height={600} 
        style={{ border: '2px solid #fff', borderRadius: '8px', background: '#2e8b57' }}
      />
      <p style={{ marginTop: '10px', color: '#fff', fontFamily: 'sans-serif' }}>
        <strong>WASD</strong>: Move | <strong>Space</strong>: Pass/Shoot | <strong>Shift</strong>: Switch Player
      </p>
    </div>
  );
};

export default SoccerGame;