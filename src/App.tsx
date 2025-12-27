import { useEffect, useEffectEvent, useRef, useState } from "react";

const COLS = 200;
const ROWS = 200;
const INTERVAL = 1;
const SIZE = 4;

type Pixel = { r: number; g: number; b: number; luminance: number };

function* bubble(items: Pixel[]) {
  const arr = [...items];

  for (let pass = 0; pass < arr.length - 1; pass++) {
    let swapped = false;

    for (let i = 0; i < arr.length - 1 - pass; i++) {
      if (arr[i].luminance < arr[i + 1].luminance) {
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

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function fileToImage(file: File): Promise<HTMLImageElement> {
  return loadImage(URL.createObjectURL(file));
}

// converts our image to the grid
function imageToGrid(
  image: HTMLImageElement,
  cols: number,
  rows: number
): Pixel[][] {
  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image, 0, 0, cols, rows);

  const { data } = ctx.getImageData(0, 0, cols, rows);

  return Array.from({ length: cols }, (_, col) =>
    Array.from({ length: rows }, (_, row) => {
      const idx = (row * cols + col) * 4;
      const [r, g, b] = [data[idx], data[idx + 1], data[idx + 2]];
      return { r, g, b, luminance: 0.299 * r + 0.587 * g + 0.114 * b };
    })
  );
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const gridRef = useRef<Pixel[][] | null>(null);
  const generatorsRef = useRef<Generator<Pixel[], Pixel[]>[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [hasImage, setHasImage] = useState(false);

  function drawGrid() {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx || !gridRef.current) return;

    const imageData = ctx.createImageData(COLS * SIZE, ROWS * SIZE);
    const data = imageData.data;

    for (let col = 0; col < COLS; col++) {
      for (let row = 0; row < ROWS; row++) {
        const { r, g, b } = gridRef.current[col][row];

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

  async function setImage(img: HTMLImageElement) {
    setIsRunning(false);
    imageRef.current = img;
    gridRef.current = imageToGrid(img, COLS, ROWS);
    if (hasImage) {
      drawGrid();
    } else {
      setHasImage(true);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImage(await fileToImage(file));
  }

  async function loadMona() {
    setImage(await loadImage("/mona.jpg"));
  }
  const initMona = useEffectEvent(loadMona);

  useEffect(() => {
    if (!hasImage) {
      initMona();
    } else {
      drawGrid();
    }
  }, [hasImage]);

  useEffect(() => {
    if (!isRunning || !gridRef.current) return;

    generatorsRef.current = gridRef.current.map(col => bubble(col));

    const interval = setInterval(() => {
      let anyActive = false;

      for (let i = 0; i < generatorsRef.current.length; i++) {
        const result = generatorsRef.current[i].next();
        if (!result.done) {
          anyActive = true;
          gridRef.current![i] = result.value;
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
    if (!imageRef.current) return;
    setIsRunning(false);
    gridRef.current = imageToGrid(imageRef.current, COLS, ROWS);
    drawGrid();
  };

  return (
    <div style={{ padding: 20, textAlign: "center" }}>
      <div style={{ marginBottom: 20 }}>
        <input type="file" accept="image/*" onChange={handleFileChange} />
        <button
          onClick={handleStart}
          disabled={isRunning || !hasImage}
          style={{ marginLeft: 10 }}
        >
          Start
        </button>
        <button
          onClick={handleReset}
          disabled={!hasImage}
          style={{ marginLeft: 10 }}
        >
          Reset
        </button>
        <button onClick={loadMona} style={{ marginLeft: 10 }}>
          Mona
        </button>
      </div>
      {hasImage && (
        <canvas
          ref={canvasRef}
          width={COLS * SIZE}
          height={ROWS * SIZE}
          style={{ maxHeight: "100vh", maxWidth: "100vw" }}
        />
      )}
    </div>
  );
}
