import { useRef, useState } from "react";
import { Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";

const WIDTH = 600;
const HEIGHT = 200;

/** Draw with a finger, stylus or mouse. Reports the drawing as a PNG, or null when cleared. */
export default function SignaturePad({ onChange }: { onChange: (png: string | null) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [empty, setEmpty] = useState(true);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - box.left) * WIDTH) / box.width, y: ((e.clientY - box.top) * HEIGHT) / box.height };
  };

  const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const context = e.currentTarget.getContext("2d")!;
    const { x, y } = point(e);
    context.lineWidth = 3;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#111827";
    context.beginPath();
    context.moveTo(x, y);
  };

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const context = e.currentTarget.getContext("2d")!;
    const { x, y } = point(e);
    context.lineTo(x, y);
    context.stroke();
    setEmpty(false);
  };

  const end = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    drawing.current = false;
    // A tap without a stroke is not a signature
    if (!empty) onChange(e.currentTarget.toDataURL("image/png"));
  };

  const clear = () => {
    canvasRef.current!.getContext("2d")!.clearRect(0, 0, WIDTH, HEIGHT);
    setEmpty(true);
    onChange(null);
  };

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        aria-label="Customer signature"
        role="img"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        className="w-full touch-none rounded-md border border-dashed bg-white"
        style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}
      />
      <div className="mt-1 flex items-center justify-between">
        <span className="text-[11px] text-muted-foreground">Customer signs in the box</span>
        <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={clear} disabled={empty}>
          <Eraser size={12} /> Clear
        </Button>
      </div>
    </div>
  );
}
