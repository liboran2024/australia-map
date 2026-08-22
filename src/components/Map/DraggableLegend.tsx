/**
 * DraggableLegend — 可拖拽 + 可折叠的图例容器
 */

import { useRef, useState, useEffect, useCallback, type ReactNode } from "react";

export default function DraggableLegend({ children }: { children: ReactNode }) {
  const [pos, setPos] = useState({ x: 14, y: window.innerHeight - 180 });
  const [collapsed, setCollapsed] = useState(false);
  const dragging = useRef(false);
  const offset = useRef({ x: 0, y: 0 });

  const onDown = useCallback((e: React.MouseEvent) => {
    dragging.current = true;
    offset.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
    e.preventDefault();
  }, [pos]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragging.current) return;
      setPos({ x: e.clientX - offset.current.x, y: e.clientY - offset.current.y });
    };
    const onUp = () => { dragging.current = false; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  return (
    <div
      className="absolute z-[910]"
      style={{ left: pos.x, top: pos.y }}
    >
      <div className="pointer-events-auto">
        {/* 手柄条 */}
        <div
          className="flex items-center justify-between h-5 px-2 cursor-grab active:cursor-grabbing select-none"
          style={{
            background: "rgba(255,250,240,0.8)",
            backdropFilter: "blur(8px)",
            border: "1px solid rgba(160,120,80,0.25)",
            borderBottom: collapsed ? "1px solid rgba(160,120,80,0.25)" : "none",
            borderRadius: collapsed ? "6px" : "6px 6px 0 0",
          }}
          onMouseDown={onDown}
        >
          <span className="text-[#c0b090] text-[8px] tracking-widest">⋮⋮⋮</span>
          <button
            onClick={(e) => { e.stopPropagation(); setCollapsed(!collapsed); }}
            className="text-[#a09080] text-xs leading-none w-4 h-4 flex items-center justify-center hover:text-[#5a3e20]"
          >
            {collapsed ? "+" : "−"}
          </button>
        </div>
        {/* 内容（折叠时隐藏） */}
        {!collapsed && (
          <div
            className="rounded-b-lg p-3 pt-2"
            style={{
              background: "rgba(255,250,240,0.8)",
              backdropFilter: "blur(10px)",
              border: "1px solid rgba(160,120,80,0.25)",
              borderTop: "none",
            }}
          >
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
