import React, { useState } from "react";
import { Chip, Icon } from "../ui/index.js";

export function EditableChips({ label, values, onChange, suggestions = [], limit = 5, emoji = {} }) {
  const [adding, setAdding] = useState(false);
  const [input, setInput] = useState("");

  const add = (value) => {
    const next = value.trim();
    if (!next || values.includes(next) || values.length >= limit) return;
    onChange([...values, next]);
    setInput("");
    setAdding(false);
  };

  const toggle = (value) => onChange(values.includes(value) ? values.filter((item) => item !== value) : values.length < limit ? [...values, value] : values);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5" aria-label={label}>
        {values.map((value) => (
          <Chip
            key={value}
            active={true} aria-pressed="true" onClick={() => toggle(value)} className="border-line bg-surface-muted text-ink hover:border-bordeaux/30">
            {emoji[value] && <span aria-hidden="true">{emoji[value]}</span>}{value}
          </Chip>
        ))}
        {suggestions.filter((value) => !values.includes(value)).slice(0, 2).map((value) => (
          <Chip
            key={value}
            active={false}
            onClick={() => toggle(value)}
            className="opacity-60 hover:opacity-100"
          >{emoji[value] && <span aria-hidden="true">{emoji[value]}</span>}{value}</Chip>
        ))}
        <button type="button" aria-label={`${label}を追加`} aria-expanded={adding} onClick={() => setAdding((current) => !current)} className="tap-target inline-flex items-center justify-center rounded-full border border-line bg-surface text-ink-muted transition hover:border-bordeaux/45 hover:text-bordeaux">
          <Icon name={adding ? "close" : "plus"} size={17} />
        </button>
      </div>
      {adding && (
        <div className="mt-2 flex gap-2 animate-vinea-enter">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(input); } }}
            maxLength={20}
            autoFocus
            aria-label={`${label}の追加項目`}
            placeholder="項目を入力"
            className="min-h-11 min-w-0 flex-1 rounded-control border border-line bg-surface px-3 font-ui text-xs text-ink outline-none focus:border-bordeaux/50"
          />
          <button type="button" onClick={() => add(input)} disabled={!input.trim()} className="min-h-11 rounded-pill bg-bordeaux px-3 font-ui text-xs text-surface disabled:opacity-40">追加</button>
        </div>
      )}
    </div>
  );
}
