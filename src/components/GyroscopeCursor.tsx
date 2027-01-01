"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Custom Gyroscope Cursor that rotates the pointer arrow toward its movement
 * direction while keeping the pixel-art sushi sprite right beside it.
 */
export function GyroscopeCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [isTextInput, setIsTextInput] = useState(false);

  const arrowWrapRef = useRef<HTMLDivElement>(null);
  const arrowRotateRef = useRef<HTMLDivElement>(null);
  const sushiRef = useRef<HTMLDivElement>(null);

  const targetPos = useRef({ x: -100, y: -100 });
  const lastAnglePos = useRef({ x: -100, y: -100 });
  const targetAngle = useRef(-35);
  const currentAngle = useRef(-35);
  const sushiPos = useRef({ x: -100, y: -100 });
  const hasMovedRef = useRef(false);
  const rafId = useRef<number>(0);

  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!finePointer.matches) return;

    setEnabled(true);

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;

      const x = e.clientX;
      const y = e.clientY;
      targetPos.current = { x, y };

      if (!hasMovedRef.current) {
        hasMovedRef.current = true;
        sushiPos.current = { x, y };
        lastAnglePos.current = { x, y };
        setVisible(true);
      }

      const target = e.target as HTMLElement | null;
      const overInput = Boolean(
        target?.closest('input, textarea, [contenteditable="true"]')
      );
      setIsTextInput(overInput);

      const dx = x - lastAnglePos.current.x;
      const dy = y - lastAnglePos.current.y;
      if (Math.hypot(dx, dy) > 2.5) {
        // SVG arrow points straight up (0deg); +90 aligns 0rad (right) to +90deg.
        targetAngle.current = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        lastAnglePos.current = { x, y };
      }
    };

    const onPointerDown = () => setIsPressed(true);
    const onPointerUp = () => setIsPressed(false);
    const onMouseLeave = () => setVisible(false);
    const onMouseEnter = () => setVisible(true);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave);
    document.addEventListener("mouseenter", onMouseEnter);

    const animate = () => {
      // Shortest-angle interpolation so the arrow never spins 360deg across +/-180
      const diff =
        ((targetAngle.current - currentAngle.current + 540) % 360) - 180;
      currentAngle.current += diff * 0.24;

      // Subtle spring follow for the sushi sprite
      sushiPos.current.x += (targetPos.current.x - sushiPos.current.x) * 0.35;
      sushiPos.current.y += (targetPos.current.y - sushiPos.current.y) * 0.35;

      if (arrowWrapRef.current) {
        arrowWrapRef.current.style.transform = `translate3d(${targetPos.current.x}px, ${targetPos.current.y}px, 0)`;
      }
      if (arrowRotateRef.current) {
        arrowRotateRef.current.style.transform = `rotate(${currentAngle.current.toFixed(2)}deg)`;
      }
      if (sushiRef.current) {
        sushiRef.current.style.transform = `translate3d(${sushiPos.current.x + 6}px, ${sushiPos.current.y + 10}px, 0)`;
      }

      rafId.current = requestAnimationFrame(animate);
    };

    rafId.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId.current);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("mouseenter", onMouseEnter);
    };
  }, []);

  if (!enabled) return null;

  const hidden = !visible || isTextInput;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[99999] overflow-hidden select-none transition-opacity duration-150"
      style={{ opacity: hidden ? 0 : 1 }}
    >
      {/* Gyroscope Arrow (rotates toward movement direction) */}
      <div
        ref={arrowWrapRef}
        className="fixed top-0 left-0 will-change-transform"
        style={{ marginLeft: "-10px", marginTop: "-4px" }}
      >
        <div
          ref={arrowRotateRef}
          className="will-change-transform transition-[scale] duration-100"
          style={{
            transformOrigin: "10px 4px",
            scale: isPressed ? "0.86" : "1",
          }}
        >
          <svg
            width="20"
            height="22"
            viewBox="0 0 20 22"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
          >
            <path
              d="M10 1.5L18 19.5L10 15.2L2 19.5L10 1.5Z"
              className="fill-zinc-950 stroke-white dark:fill-white dark:stroke-zinc-950"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Spicy Tuna Sushi sprite (kept upright beside the cursor) */}
      <div
        ref={sushiRef}
        className="fixed top-0 left-0 will-change-transform"
      >
        <img
          src="/sushi-only.png"
          alt=""
          width={31}
          height={26}
          draggable={false}
          className="block select-none"
          style={{ imageRendering: "pixelated" }}
        />
      </div>
    </div>
  );
}
