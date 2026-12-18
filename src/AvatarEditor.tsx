import { useLayoutEffect, useRef, useState } from "react";
import "./avatar.css";

const side = 320;
const center = { x: 0, y: 0, zoom: 1 };
const clamp = (n: number) => Math.round(Math.max(-100, Math.min(100, n)));

export function AvatarEditor({
  save,
  cancel,
}: {
  save: (blob: Blob) => Promise<void>;
  cancel: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{
    id: number;
    left: number;
    top: number;
    x: number;
    y: number;
  } | null>(null);
  const [image, setImage] = useState<HTMLImageElement>();
  const [crop, setCrop] = useState(center);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { x, y, zoom } = crop;
  const scale = image
    ? (side * zoom) / Math.min(image.naturalWidth, image.naturalHeight)
    : 0;
  const w = image ? Math.max(side, image.naturalWidth * scale) : side;
  const h = image ? Math.max(side, image.naturalHeight * scale) : side;
  const dx = (w - side) / 2,
    dy = (h - side) / 2;

  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !image) return;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, side, side);
    ctx.drawImage(image, dx * (x / 100 - 1), dy * (y / 100 - 1), w, h);
  }, [image, dx, dy, x, y, w, h]);

  async function load(file: File) {
    setImage(undefined);
    setError("");
    drag.current = null;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 10 * 1024 * 1024
    ) {
      setError("Chọn ảnh JPG, PNG hoặc WebP tối đa 10 MiB.");
      return;
    }
    const url = URL.createObjectURL(file);
    setBusy(true);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      setCrop(center);
      setImage(img);
    } catch {
      setError("Không đọc được ảnh. Hãy chọn tệp khác.");
    } finally {
      URL.revokeObjectURL(url);
      setBusy(false);
    }
  }

  async function submit() {
    const el = canvas.current;
    if (!el || !image || busy) return;
    setBusy(true);
    setError("");
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        el.toBlob(resolve, "image/jpeg", 0.9),
      );
      if (!blob) throw Error();
      await save(blob);
    } catch {
      setError("Chưa lưu được ảnh đại diện. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="avatarEditor stack"
      aria-label="Chỉnh ảnh đại diện"
      aria-busy={busy}
    >
      <label>
        Chọn ảnh đại diện
        <input
          type="file"
          disabled={busy}
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (file) void load(file);
          }}
        />
      </label>
      {image ? (
        <div className="avatarCrop">
          <canvas
            ref={canvas}
            width={side}
            height={side}
            role="img"
            aria-label="Xem trước ảnh đại diện"
            onPointerDown={(e) => {
              if (busy || !e.isPrimary || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = {
                id: e.pointerId,
                left: e.clientX,
                top: e.clientY,
                x,
                y,
              };
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || d.id !== e.pointerId || busy) return;
              const ratio =
                (100 * side) / e.currentTarget.getBoundingClientRect().width;
              setCrop({
                zoom,
                x: dx ? clamp(d.x + ((e.clientX - d.left) * ratio) / dx) : 0,
                y: dy ? clamp(d.y + ((e.clientY - d.top) * ratio) / dy) : 0,
              });
            }}
          />
          <div className="stack">
            <small>
              Kéo ảnh hoặc dùng thanh trượt. Phóng to để di chuyển ảnh theo cả
              hai chiều.
            </small>
            <label>
              Thu phóng · {Math.round(zoom * 100)}%
              <input
                type="range"
                min="1"
                max="5"
                step="0.01"
                disabled={busy}
                value={zoom}
                aria-valuetext={Math.round(zoom * 100) + "%"}
                onChange={(e) =>
                  setCrop({ ...crop, zoom: e.currentTarget.valueAsNumber })
                }
              />
            </label>
            {(["x", "y"] as const).map((axis) => (
              <label key={axis}>
                {axis === "x" ? "Trái / phải" : "Lên / xuống"}
                <input
                  type="range"
                  min="-100"
                  max="100"
                  disabled={busy || !(axis === "x" ? dx : dy)}
                  value={crop[axis]}
                  onChange={(e) =>
                    setCrop({ ...crop, [axis]: e.currentTarget.valueAsNumber })
                  }
                />
              </label>
            ))}
            <button
              type="button"
              disabled={busy}
              onClick={() => setCrop(center)}
            >
              Đặt lại vị trí
            </button>
          </div>
        </div>
      ) : (
        <small>JPG, PNG hoặc WebP · Tối đa 10 MiB</small>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="tools">
        <button
          type="button"
          className="primary"
          disabled={!image || busy}
          onClick={() => void submit()}
        >
          Lưu ảnh đại diện
        </button>
        <button type="button" disabled={busy} onClick={cancel}>
          Hủy
        </button>
      </div>
    </section>
  );
}
