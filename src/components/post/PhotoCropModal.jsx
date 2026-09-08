import React, { useRef, useState } from "react";
import { Button, Icon, Modal } from "../ui/index.js";

const MAX_DISPLAY = 320;
const MIN_BOX = 48;
const MAX_OUTPUT_EDGE = 1000;
const MAX_BYTES = 700 * 1024;

const HANDLES = [
  { id: "nw", cursor: "nwse-resize", top: true, left: true },
  { id: "ne", cursor: "nesw-resize", top: true, left: false },
  { id: "sw", cursor: "nesw-resize", top: false, left: true },
  { id: "se", cursor: "nwse-resize", top: false, left: false },
];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function canvasToCompressedDataUrl(canvas) {
  let quality = 0.86;
  let dataUrl = canvas.toDataURL("image/jpeg", quality);
  while (dataUrl.length * 0.75 > MAX_BYTES && quality > 0.35) {
    quality -= 0.12;
    dataUrl = canvas.toDataURL("image/jpeg", quality);
  }
  return dataUrl;
}

export function PhotoCropModal({ src, onCancel, onConfirm }) {
  const imgRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [naturalSize, setNaturalSize] = useState({ width: 1, height: 1 });
  const [box, setBox] = useState({ left: 0, top: 0, right: 0, bottom: 0 });
  const dragRef = useRef(null);

  const displayScale = Math.min(MAX_DISPLAY / naturalSize.width, MAX_DISPLAY / naturalSize.height, 1);
  const displayedWidth = naturalSize.width * displayScale;
  const displayedHeight = naturalSize.height * displayScale;

  const handleImageLoad = (event) => {
    const width = event.target.naturalWidth;
    const height = event.target.naturalHeight;
    const scale = Math.min(MAX_DISPLAY / width, MAX_DISPLAY / height, 1);
    const dw = width * scale;
    const dh = height * scale;
    const inset = Math.min(dw, dh) * 0.12;
    setNaturalSize({ width, height });
    setBox({ left: inset, top: inset, right: dw - inset, bottom: dh - inset });
    setReady(true);
  };

  const startBodyDrag = (event) => {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { type: "move", startX: event.clientX, startY: event.clientY, start: box };
  };

  const startHandleDrag = (handleId) => (event) => {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { type: "resize", handleId, startX: event.clientX, startY: event.clientY, start: box };
  };

  const onDrag = (event) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    const { left, top, right, bottom } = drag.start;

    if (drag.type === "move") {
      const shiftX = clamp(dx, -left, displayedWidth - right);
      const shiftY = clamp(dy, -top, displayedHeight - bottom);
      setBox({ left: left + shiftX, top: top + shiftY, right: right + shiftX, bottom: bottom + shiftY });
      return;
    }

    let next = { left, top, right, bottom };
    if (drag.handleId === "nw") {
      next.left = clamp(left + dx, 0, right - MIN_BOX);
      next.top = clamp(top + dy, 0, bottom - MIN_BOX);
    } else if (drag.handleId === "ne") {
      next.right = clamp(right + dx, left + MIN_BOX, displayedWidth);
      next.top = clamp(top + dy, 0, bottom - MIN_BOX);
    } else if (drag.handleId === "sw") {
      next.left = clamp(left + dx, 0, right - MIN_BOX);
      next.bottom = clamp(bottom + dy, top + MIN_BOX, displayedHeight);
    } else if (drag.handleId === "se") {
      next.right = clamp(right + dx, left + MIN_BOX, displayedWidth);
      next.bottom = clamp(bottom + dy, top + MIN_BOX, displayedHeight);
    }
    setBox(next);
  };

  const endDrag = () => { dragRef.current = null; };

  const confirm = () => {
    const sx = box.left / displayScale;
    const sy = box.top / displayScale;
    const sWidth = (box.right - box.left) / displayScale;
    const sHeight = (box.bottom - box.top) / displayScale;
    const outputScale = Math.min(1, MAX_OUTPUT_EDGE / Math.max(sWidth, sHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(sWidth * outputScale);
    canvas.height = Math.round(sHeight * outputScale);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(imgRef.current, sx, sy, sWidth, sHeight, 0, 0, canvas.width, canvas.height);
    onConfirm(canvasToCompressedDataUrl(canvas));
  };

  return (
    <Modal open onClose={onCancel} labelledBy="photo-crop-title" className="max-w-sm">
      <h2 id="photo-crop-title" className="mb-1 font-display text-[16px] font-semibold text-bordeaux">写真をトリミング</h2>
      <p className="mb-4 text-[10px] leading-5 text-ink-muted">四隅をドラッグして切り取る範囲を調整し、枠の中をドラッグして位置を動かせます。</p>

      <div
        className="relative mx-auto touch-none select-none overflow-hidden rounded-card bg-surface-muted"
        style={{ width: displayedWidth || MAX_DISPLAY, height: displayedHeight || MAX_DISPLAY }}
        onPointerMove={onDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <img
          ref={imgRef}
          src={src}
          alt=""
          draggable={false}
          onLoad={handleImageLoad}
          className="absolute left-0 top-0 max-w-none"
          style={{ width: displayedWidth, height: displayedHeight, opacity: ready ? 1 : 0 }}
        />

        {ready && (
          <div
            onPointerDown={startBodyDrag}
            className="absolute cursor-move border-2 border-surface"
            style={{
              left: box.left,
              top: box.top,
              width: box.right - box.left,
              height: box.bottom - box.top,
              boxShadow: "0 0 0 9999px rgba(23,17,26,0.55)",
            }}
          >
            {HANDLES.map((handle) => (
              <div
                key={handle.id}
                onPointerDown={startHandleDrag(handle.id)}
                className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 touch-none rounded-full border-2 border-bordeaux bg-surface shadow-card"
                style={{ top: handle.top ? 0 : "100%", left: handle.left ? 0 : "100%", cursor: handle.cursor }}
              />
            ))}
          </div>
        )}
      </div>

      <div className="mt-5 flex gap-2">
        <Button type="button" variant="ghost" onClick={onCancel} className="flex-1 border border-line">キャンセル</Button>
        <Button type="button" onClick={confirm} disabled={!ready} className="flex-[1.4]"><Icon name="check" size={16} />決定</Button>
      </div>
    </Modal>
  );
}
