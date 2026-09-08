import React from "react";
import { Card, Icon, StatePanel } from "./ui/index.js";

function Avatar({ name, size = 40 }) {
  return (
    <span
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-champagne/70 bg-[radial-gradient(circle_at_35%_25%,#f8e9e3,transparent_64%),#f4ece7] font-display text-bordeaux"
    >
      {(name || "宵").slice(0, 1)}
    </span>
  );
}

function formatDate(iso) {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("ja-JP", { month: "long", day: "numeric" }) + " " + date.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
}

export default function MessageList({ messages = [], onBack }) {
  const sorted = [...messages].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return (
    <div className="-mx-4 -mt-5 min-h-full bg-canvas">
      <header className="sticky top-0 z-10 flex min-h-[58px] items-center gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur-md">
        <button type="button" onClick={onBack} aria-label="前の画面へ戻る" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-surface-muted active:scale-95">
          <Icon name="chevronRight" size={20} className="rotate-180" />
        </button>
        <h1 className="min-w-0 flex-1 truncate font-display text-[18px] font-semibold text-bordeaux">メッセージ付き乾杯</h1>
      </header>

      <div className="space-y-3 px-4 pb-8 pt-4">
        {sorted.length === 0 ? (
          <StatePanel state="empty" title="メッセージはまだありません" description="メッセージ付きの乾杯が届くと、ここに表示されます。" />
        ) : (
          sorted.map((message) => (
            <Card key={message.id} className={`p-3.5 ${!message.read ? "border-bordeaux/30 bg-bordeaux/5" : ""}`}>
              <div className="flex items-start gap-3">
                <Avatar name={message.senderName} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="truncate font-display text-[13px] font-semibold text-ink">{message.senderName}さんから乾杯</strong>
                    {!message.read && <span className="h-2 w-2 shrink-0 rounded-full bg-bordeaux" aria-label="未読" />}
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap font-ui text-[11.5px] leading-[1.7] text-ink">{message.message}</p>
                  <p className="mt-1.5 text-[9px] text-ink-muted">{formatDate(message.createdAt)}</p>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
