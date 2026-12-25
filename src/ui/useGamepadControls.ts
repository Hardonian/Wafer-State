import { useEffect, useRef } from 'react';

export interface GamepadActionHandlers {
  enabled: boolean;
  onAdvanceQuarter: () => void;
  onCloseOverlay: () => void;
  onToggleTech: () => void;
  onToggleEmpire: () => void;
  onToggleSettings: () => void;
  onCycleTool: (delta: -1 | 1) => void;
}

export interface GamepadCameraDeltaDetail {
  panX: number;
  panZ: number;
  orbitYaw: number;
  zoom: number;
}

/**
 * Lightweight Steam Deck / standard controller hook using the Web Gamepad API.
 * - Left Stick / D-Pad: pan 3D cleanroom camera
 * - Right Stick: orbit yaw & zoom
 * - LB / RB (buttons 4 / 5): cycle selected building tool
 * - A (button 0): advance quarter
 * - B (button 1): close open modal/drawer
 * - X (button 2): toggle Empire Strategy drawer
 * - Y (button 3): toggle Tech Tree
 * - Start (button 9): toggle Settings/Save
 * Completely safe no-op in headless/non-controller environments.
 */
export function useGamepadControls(handlers: GamepadActionHandlers): void {
  const ref = useRef(handlers);
  ref.current = handlers;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    if (typeof navigator.getGamepads !== 'function') return;

    let rafId = 0;
    const prevPressed = new Map<number, boolean>();
    const deadzone = 0.22;

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (!ref.current.enabled) return;

      const pads = navigator.getGamepads();
      let pad: Gamepad | null = null;
      for (let i = 0; i < pads.length; i++) {
        if (pads[i]?.connected) {
          pad = pads[i]!;
          break;
        }
      }
      if (!pad) return;

      const edgePressed = (btnIdx: number): boolean => {
        const now = Boolean(pad!.buttons[btnIdx]?.pressed);
        const was = prevPressed.get(btnIdx) ?? false;
        prevPressed.set(btnIdx, now);
        return now && !was;
      };

      if (edgePressed(0)) ref.current.onAdvanceQuarter(); // A
      if (edgePressed(1)) ref.current.onCloseOverlay(); // B
      if (edgePressed(2)) ref.current.onToggleEmpire(); // X
      if (edgePressed(3)) ref.current.onToggleTech(); // Y
      if (edgePressed(4)) ref.current.onCycleTool(-1); // LB
      if (edgePressed(5)) ref.current.onCycleTool(1); // RB
      if (edgePressed(9)) ref.current.onToggleSettings(); // Start

      // Left stick + D-pad pan, Right stick orbit/zoom
      const lx = Math.abs(pad.axes[0] ?? 0) > deadzone ? (pad.axes[0] ?? 0) : 0;
      const ly = Math.abs(pad.axes[1] ?? 0) > deadzone ? (pad.axes[1] ?? 0) : 0;
      const rx = Math.abs(pad.axes[2] ?? 0) > deadzone ? (pad.axes[2] ?? 0) : 0;
      const ry = Math.abs(pad.axes[3] ?? 0) > deadzone ? (pad.axes[3] ?? 0) : 0;

      const dpadX = (pad.buttons[15]?.pressed ? 1 : 0) - (pad.buttons[14]?.pressed ? 1 : 0);
      const dpadY = (pad.buttons[13]?.pressed ? 1 : 0) - (pad.buttons[12]?.pressed ? 1 : 0);

      const panX = lx + dpadX * 0.8;
      const panZ = ly + dpadY * 0.8;

      if (panX !== 0 || panZ !== 0 || rx !== 0 || ry !== 0) {
        const detail: GamepadCameraDeltaDetail = {
          panX,
          panZ,
          orbitYaw: rx,
          zoom: ry,
        };
        window.dispatchEvent(new CustomEvent<GamepadCameraDeltaDetail>('wafer:gamepad-cam', { detail }));
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);
}
