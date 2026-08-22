import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";

interface DraggablePanelProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
  initialX?: number;
  initialY?: number;
}

export default function DraggablePanel({
  title,
  children,
  className = "",
  initialX,
  initialY,
}: DraggablePanelProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: window.innerWidth - 340, y: 16 });
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isMinimized, setIsMinimized] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // 初始化位置
  useEffect(() => {
    const x = initialX !== undefined ? initialX : window.innerWidth - 340;
    const y = initialY !== undefined ? initialY : 16;
    setPosition({ x, y });
  }, [initialX, initialY]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isMinimized) return;
    e.preventDefault();
    setIsDragging(true);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      
      let newX = e.clientX - dragStart.x;
      let newY = e.clientY - dragStart.y;
      
      // 边界检查
      const maxX = window.innerWidth - 320;
      const maxY = window.innerHeight - 100;
      newX = Math.max(0, Math.min(maxX, newX));
      newY = Math.max(0, Math.min(maxY, newY));
      
      setPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, dragStart]);

  return (
    <motion.div
      ref={panelRef}
      className={`absolute bg-slate-800/95 backdrop-blur-sm rounded-lg shadow-xl border border-slate-700 ${className}`}
      style={{
        left: position.x,
        top: position.y,
        width: 320,
        zIndex: isDragging ? 1000 : 100,
        cursor: isDragging ? "grabbing" : "default",
      }}
    >
      {/* 标题栏 */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b border-slate-700 cursor-grab active:cursor-grabbing hover:bg-slate-700/50 transition-colors"
        onMouseDown={handleMouseDown}
      >
        <div className="flex items-center gap-2">
          {title && (
            <h3 className="font-display font-bold text-lg text-white">{title}</h3>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            {isMinimized ? "⋁" : "−"}
          </button>
        </div>
      </div>

      {/* 内容 */}
      {!isMinimized && (
        <div className="p-4">{children}</div>
      )}

      {/* 拖拽提示 */}
      {isDragging && (
        <div className="absolute inset-0 border-2 border-dashed border-blue-500 rounded-lg pointer-events-none" />
      )}
    </motion.div>
  );
}