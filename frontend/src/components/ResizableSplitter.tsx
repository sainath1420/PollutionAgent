import { useState, useRef, useEffect, useCallback } from 'react';
import Draggable, { DraggableData, DraggableEvent } from 'react-draggable';

interface ResizableSplitterProps {
  leftPanel: React.ReactNode;
  rightPanel: React.ReactNode;
  initialLeftWidth?: number; // in pixels, 0 means use flex-1 (auto)
  minLeftWidth?: number;
  minRightWidth?: number;
}

export default function ResizableSplitter({
  leftPanel,
  rightPanel,
  initialLeftWidth = 0,
  minLeftWidth = 300,
  minRightWidth = 300,
}: ResizableSplitterProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [leftWidth, setLeftWidth] = useState<number | null>(
    initialLeftWidth > 0 ? initialLeftWidth : null
  );
  const [isDragging, setIsDragging] = useState(false);
  const [startLeftWidth, setStartLeftWidth] = useState(0);
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });

  // Initialize left width on mount
  useEffect(() => {
    if (containerRef.current && leftWidth === null) {
      // Set initial width based on container (default: container - 384px for chat)
      const containerWidth = containerRef.current.offsetWidth;
      setLeftWidth(containerWidth - 384); // Default chat width
    }
  }, [leftWidth]);

  const handleStart = useCallback(() => {
    setIsDragging(true);
    if (containerRef.current) {
      const currentWidth = leftWidth || (containerRef.current.offsetWidth - 384);
      setStartLeftWidth(currentWidth);
      setDragPosition({ x: 0, y: 0 });
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    }
  }, [leftWidth]);

  const handleDrag = useCallback((_e: DraggableEvent, data: DraggableData) => {
    if (!containerRef.current) return;
    
    const containerWidth = containerRef.current.offsetWidth;
    const deltaX = data.x;
    const newLeftWidth = startLeftWidth + deltaX;
    const rightWidth = containerWidth - newLeftWidth - 4; // 4px for splitter
    
    // Enforce min widths
    if (newLeftWidth >= minLeftWidth && rightWidth >= minRightWidth) {
      setLeftWidth(newLeftWidth);
      setDragPosition({ x: deltaX, y: 0 });
    }
  }, [minLeftWidth, minRightWidth, startLeftWidth]);

  const handleStop = useCallback(() => {
    setIsDragging(false);
    setDragPosition({ x: 0, y: 0 });
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, []);

  const currentLeftWidth = leftWidth || (containerRef.current ? containerRef.current.offsetWidth - 384 : 600);
  const currentRightWidth = containerRef.current ? containerRef.current.offsetWidth - currentLeftWidth - 4 : 384;

  return (
    <div 
      ref={containerRef}
      className="flex-1 h-full relative flex flex-row overflow-hidden"
    >
      {/* Left Panel (Map) */}
      <div
        className="relative h-full overflow-hidden"
        style={{
          width: `${currentLeftWidth}px`,
          flex: '0 0 auto',
          minWidth: `${minLeftWidth}px`,
        }}
      >
        {leftPanel}
      </div>

      {/* Draggable Splitter */}
      <Draggable
        axis="x"
        onStart={handleStart}
        onDrag={handleDrag}
        onStop={handleStop}
        position={dragPosition}
      >
        <div
          className={`w-1 h-full bg-slate-300/50 hover:bg-primary/50 cursor-col-resize flex items-center justify-center transition-colors z-30 relative ${
            isDragging ? 'bg-primary/70' : ''
          }`}
          style={{ touchAction: 'none' }}
        >
          <div className="w-0.5 h-12 bg-slate-400/50 rounded-full" />
        </div>
      </Draggable>

      {/* Right Panel (Chat) */}
      <div
        className="relative h-full overflow-hidden flex-shrink-0"
        style={{
          width: `${currentRightWidth}px`,
          minWidth: `${minRightWidth}px`,
        }}
      >
        {rightPanel}
      </div>
    </div>
  );
}

