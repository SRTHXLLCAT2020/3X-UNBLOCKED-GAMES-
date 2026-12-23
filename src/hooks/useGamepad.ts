import { useEffect, useRef, useState } from 'react';
import type { GamepadInputState } from '../types';

const DEFAULT_STATE: GamepadInputState = {
  connected: false,
  name: '',
  left: false,
  right: false,
  up: false,
  down: false,
  axisX: 0,
  axisY: 0,
  actionA: false,
  actionB: false,
  actionX: false,
  start: false,
};

export function useGamepad(): GamepadInputState {
  const [state, setState] = useState<GamepadInputState>(DEFAULT_STATE);
  const lastJsonRef = useRef<string>('');

  useEffect(() => {
    if (typeof window === 'undefined' || !navigator.getGamepads) return;

    let rafId = 0;

    const poll = () => {
      const pads = navigator.getGamepads();
      const pad = pads ? Array.from(pads).find((p) => p && p.connected) : null;

      let next: GamepadInputState = DEFAULT_STATE;
      if (pad) {
        const ax = pad.axes[0] ?? 0;
        const ay = pad.axes[1] ?? 0;
        const deadzone = 0.25;

        const dpadLeft = Boolean(pad.buttons[14]?.pressed);
        const dpadRight = Boolean(pad.buttons[15]?.pressed);
        const dpadUp = Boolean(pad.buttons[12]?.pressed);
        const dpadDown = Boolean(pad.buttons[13]?.pressed);

        next = {
          connected: true,
          name: pad.id.slice(0, 32),
          left: dpadLeft || ax < -deadzone,
          right: dpadRight || ax > deadzone,
          up: dpadUp || ay < -deadzone,
          down: dpadDown || ay > deadzone,
          axisX: Math.abs(ax) > deadzone ? ax : 0,
          axisY: Math.abs(ay) > deadzone ? ay : 0,
          actionA: Boolean(pad.buttons[0]?.pressed),
          actionB: Boolean(pad.buttons[1]?.pressed),
          actionX: Boolean(pad.buttons[2]?.pressed || pad.buttons[3]?.pressed),
          start: Boolean(pad.buttons[9]?.pressed),
        };
      }

      const serialized = `${next.connected}|${next.left}|${next.right}|${next.up}|${next.down}|${next.actionA}|${next.actionB}|${next.actionX}|${next.start}|${Math.round(next.axisX * 10)}|${Math.round(next.axisY * 10)}`;
      if (serialized !== lastJsonRef.current) {
        lastJsonRef.current = serialized;
        setState(next);
      }

      rafId = requestAnimationFrame(poll);
    };

    rafId = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return state;
}
