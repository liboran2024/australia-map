import { useState, useRef, useEffect, useCallback } from "react";

interface DraggableOptions {
  initialX?: number;
  initialY?: number;
  panelWidth?: number;
}

export function useDraggable(options: DraggableOptions = {}) {
  const { initialX, initialY, panelWidth = 320 } = options;
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: window.innerWidth - panelWidth - 16, y: 16 });
  const [isMinimized, setIsMinimized] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const x = initialX !== undefined ? initialX : window.innerWidth - panelWidth - 16;
    const y = initialY !== undefined ? initialY : 16;
    setPosition({ x, y });
  }, [initialX, initialY, panelWidth]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (isMinimized) return;
    e.preventDefault();
    setIsDragging(true);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
  }, [isMinimized, position]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      let newX = e.clientX - dragStart.x;
      let newY = e.clientY - dragStart.y;
      
      const maxX = window.innerWidth - panelWidth;
      const maxY = window.innerHeight - 100;
      newX = Math.max(0, Math.min(maxX, newX));
      newY = Math.max(0, Math.min(maxY, newY));
      
      setPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, dragStart, panelWidth]);

  const toggleMinimize = useCallback(() => {
    setIsMinimized(prev => !prev);
  }, []);

  return {
    position,
    isDragging,
    isMinimized,
    panelRef,
    handleMouseDown,
    toggleMinimize,
    style: {
      left: position.x,
      top: position.y,
      width: panelWidth,
      zIndex: isDragging ? 1000 : 100,
      cursor: isDragging ? "grabbing" : ("default" as const),
    },
  };
}