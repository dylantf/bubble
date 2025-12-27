import { useEffect, useRef, useState } from "react";

const ROWS = 80;
const COLS = 80;
const INTERVAL = 10;
const SIZE = 8;

function* bubble(items: number[]) {
  const arr = [...items];

  for (let pass = 0; pass < arr.length - 1; pass++) {
    let swapped = false;

    for (let i = 0; i < arr.length - 1 - pass; i++) {
      if (arr[i] > arr[i + 1]) {
        const tmp = arr[i + 1];
        arr[i + 1] = arr[i];
        arr[i] = tmp;
        swapped = true;
        yield arr;
      }
    }

    if (!swapped) break;
  }

  return arr;
}

function randomGrid(rows: number, cols: number) {
  return Array.from({ length: cols }, () =>
    Array.from({ length: rows }, () => Math.floor(Math.random() * 360))
  );
}

function hslToRgb(h: number, s: number, l: number) {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
  };
  return [
    Math.round(f(0) * 255),
    Math.round(f(8) * 255),
    Math.round(f(4) * 255),
  ];
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridRef = useRef<number[][]>(randomGrid(ROWS, COLS));
  const generatorsRef = useRef<Generator<number[], number[]>[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  function drawGrid() {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;

    const imageData = ctx.createImageData(COLS * SIZE, ROWS * SIZE);
    const data = imageData.data;

    for (let col = 0; col < COLS; col++) {
      for (let row = 0; row < ROWS; row++) {
        const hue = gridRef.current[col][row];
        const [r, g, b] = hslToRgb(hue, 70, 50);

        for (let py = 0; py < SIZE; py++) {
          for (let px = 0; px < SIZE; px++) {
            const x = col * SIZE + px;
            const y = row * SIZE + py;
            const idx = (y * COLS * SIZE + x) * 4;
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
            data[idx + 3] = 255;
          }
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }

  useEffect(() => {
    drawGrid();
  }, []);

  useEffect(() => {
    if (!isRunning) return;

    generatorsRef.current = gridRef.current.map(col => bubble(col));

    const interval = setInterval(() => {
      let anyActive = false;

      for (let i = 0; i < generatorsRef.current.length; i++) {
        const result = generatorsRef.current[i].next();
        if (!result.done) {
          anyActive = true;
          gridRef.current[i] = result.value;
        }
      }

      if (anyActive) {
        drawGrid();
      } else {
        setIsRunning(false);
      }
    }, INTERVAL);

    return () => clearInterval(interval);
  }, [isRunning]);

  const handleStart = () => setIsRunning(true);
  const handleReset = () => {
    setIsRunning(false);
    gridRef.current = randomGrid(ROWS, COLS);
    drawGrid();
  };

  return (
    <div style={{ padding: 20 }}>
      <div style={{ marginBottom: 20 }}>
        <button onClick={handleStart} disabled={isRunning}>
          Start
        </button>
        <button onClick={handleReset} style={{ marginLeft: 10 }}>
          Reset
        </button>
      </div>
      <canvas ref={canvasRef} width={COLS * SIZE} height={ROWS * SIZE} />
    </div>
  );
}
