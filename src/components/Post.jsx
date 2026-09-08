import React, { useEffect, useMemo, useState } from "react";
import { WINE_COLORS } from "../utils/tokens";
import { Button, Icon, Rating, SearchField } from "./ui/index.js";
import { EditableChips } from "./post/EditableChips";
import { FieldSection } from "./post/FieldSection";
import { PhotoCard } from "./post/PhotoCard";
import { PhotoCropModal } from "./post/PhotoCropModal";

const AROMA_SUGGESTIONS = ["ブラックチェリー", "カシス", "スミレ", "樽香", "白い花"];
const FLAVOR_SUGGESTIONS = ["エレガント", "果実味", "余韻長い", "ミネラル", "しっかり"];
const PAIRING_SUGGESTIONS = ["牛フィレ", "ハードチーズ", "牡蠣", "リゾット"];
const EMOJI = { ブラックチェリー: "🍒", カシス: "🍇", スミレ: "🪻", 牛フィレ: "🥩", ハードチーズ: "🧀", 牡蠣: "🦪" };

function initialForm(draft = {}) {
  return {
    name: draft.name || "",
    rating: Number(draft.rating) || 0,
    aromas: draft.aroma || draft.aromas || [],
    flavors: draft.flavors || [],
    pairings: draft.pairings || [], location: draft.location || "",
    note: draft.note || "",
    finish: Number(draft.finish) || 5,
    visibility: draft.visibility || "public",
    type: draft.type || "赤",
    photo: draft.photo || "",
  };
}

function Post({ onAdd, onUpdate, onToast, onClose = () => { }, draft = null, scanDraft = null, editingPost = null }) {
  const isEditing = Boolean(editingPost);
  const incomingDraft = editingPost || scanDraft || draft || {};
  const [form, setForm] = useState(() => initialForm(incomingDraft));
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [cropSrc, setCropSrc] = useState(null);

  useEffect(() => {
    if (editingPost || draft || scanDraft) setForm(initialForm(editingPost || scanDraft || draft));
  }, [editingPost, draft, scanDraft]);

  const setField = (key) => (valueOrEvent) => {
    const value = valueOrEvent?.target ? valueOrEvent.target.value : valueOrEvent;
    setForm((current) => ({ ...current, [key]: value }));
    setError("");
    if (status === "success") setStatus("idle");
  };

  const pairingText = useMemo(() => form.pairings.join("・"), [form.pairings]);

  const submit = async (event) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setError("ワイン名を入力してください。");
      onToast?.("ワイン名を入力してください");
      return;
    }
    if (!form.rating) {
      setError("星をタップして評価を選んでください。");
      onToast?.("評価を選んでください");
      return;
    }

    setStatus("submitting");
    setError("");
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 320));
      const record = {
        ...(isEditing ? {} : { id: Date.now() }),
        name,
        color: WINE_COLORS[form.type] || WINE_COLORS.赤,
        type: form.type,
        aroma: form.aromas,
        flavors: form.flavors,
        pairing: pairingText || "—",
        pairings: form.pairings,
        location: form.location.trim(),
        note: form.note.trim() || "—",
        finish: Number(form.finish),
        rating: form.rating,
        visibility: form.visibility,
        photo: form.photo,
        date: "今日",
      };
      setStatus("success");
      onToast?.(isEditing ? "投稿を更新しました 🍷" : "ワインの記録を投稿しました 🍷");
      await new Promise((resolve) => window.setTimeout(resolve, 420));
      if (isEditing) {
        await onUpdate(editingPost.id, record);
      } else {
        await onAdd(record);
        setForm(initialForm());
      }
    } catch {
      setStatus("idle");
      setError(isEditing ? "投稿を更新できませんでした。もう一度お試しください。" : "投稿を保存できませんでした。もう一度お試しください。");
    }
  };

  return (
    <>
    <form onSubmit={submit} className="-mx-1 space-y-5 pb-2 text-ink">
      <header className="relative flex min-h-10 items-center justify-center border-b border-line pb-3">
        <button type="button" aria-label="投稿を閉じる" onClick={onClose} className="tap-target absolute -left-2 top-[-8px] inline-flex items-center justify-center text-ink"><Icon name="close" size={23} /></button>
        <h2 className="font-display text-[20px] font-semibold tracking-[.04em] text-bordeaux">{isEditing ? "投稿を編集" : "投稿を作成"}</h2>
      </header>

      <PhotoCard
        photo={form.photo}
        onChange={setField("photo")}
        onPickRaw={setCropSrc}
        onError={(message) => { setError(message); onToast?.(message); }}
      />

      <FieldSection label="ワイン名">
        <SearchField aria-label="ワイン名" value={form.name} onChange={setField("name")} placeholder="ワイン名を入力" autoComplete="off" />
      </FieldSection>

      <FieldSection label="評価" hint={form.rating ? `${form.rating}.0 / 5.0` : "タップして評価"}>
        <Rating value={form.rating} onChange={setField("rating")} size={26} className="py-1 text-champagne" />
      </FieldSection>

      <FieldSection label="香り">
        <EditableChips label="香り" values={form.aromas} onChange={setField("aromas")} suggestions={AROMA_SUGGESTIONS} emoji={EMOJI} />
      </FieldSection>

      <FieldSection label="味わい">
        <EditableChips label="味わい" values={form.flavors} onChange={setField("flavors")} suggestions={FLAVOR_SUGGESTIONS} />
      </FieldSection>

      <FieldSection label="ペアリング">
        <EditableChips label="ペアリング" values={form.pairings} onChange={setField("pairings")} suggestions={PAIRING_SUGGESTIONS} emoji={EMOJI} />
      </FieldSection>

      <FieldSection label="飲んだ場所">
        <label className="flex min-h-11 items-center gap-2 rounded-pill border border-line bg-surface px-3.5 text-ink-muted focus-within:border-bordeaux/55">
          <Icon name="location" size={18} />
          <input aria-label="飲んだ場所" value={form.location} onChange={setField("location")} maxLength={80} placeholder="場所を入力（例：自宅、レストランなど）" className="min-w-0 flex-1 border-0 bg-transparent font-ui text-xs text-ink outline-none placeholder:text-ink-muted/65" />
          <Icon name="chevronRight" size={16} />
        </label>
      </FieldSection>

      <FieldSection label="感想" hint={`${form.note.length}/500`}>
        <textarea aria-label="感想" value={form.note} onChange={setField("note")} maxLength={500} rows={4} placeholder="このワインの感想を自由に記録しましょう…" className="min-h-[96px] w-full resize-none rounded-control border border-line bg-surface px-3.5 py-3 font-ui text-xs leading-5 text-ink outline-none placeholder:text-ink-muted/65 focus:border-bordeaux/55 focus:ring-2 focus:ring-bordeaux/10" />
      </FieldSection>

      <FieldSection label="余韻" hint={`${form.finish}秒`}>
        <div className="rounded-control border border-line bg-surface px-3.5 py-3">
          <input aria-label="余韻の長さ" type="range" min="1" max="10" value={form.finish} onChange={setField("finish")} className="h-1.5 w-full cursor-pointer accent-bordeaux" />
          <div className="mt-1 flex justify-between font-ui text-[9px] text-ink-muted"><span>短い</span><span>長い</span></div>
        </div>
      </FieldSection>

      <FieldSection label="公開範囲">
        <label className="flex min-h-11 items-center gap-2 border-y border-line py-2 text-ink">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface-muted text-bordeaux" aria-hidden="true">◎</span>
          <select aria-label="公開範囲" value={form.visibility} onChange={setField("visibility")} className="min-w-0 flex-1 appearance-none bg-transparent font-ui text-xs text-ink outline-none">
            <option value="public">すべてのVinèaユーザー</option>
            <option value="followers">フォロワーのみ</option>
            <option value="private">自分のみ</option>
          </select>
          <Icon name="chevronRight" size={17} className="text-ink-muted" />
        </label>
      </FieldSection>

      {error && <p role="alert" className="rounded-control border border-red-200 bg-red-50 px-3 py-2 font-ui text-xs leading-5 text-red-800 animate-vinea-enter">{error}</p>}
      {status === "success" && <p role="status" className="rounded-control border border-sage/30 bg-sage/10 px-3 py-2 text-center font-ui text-xs text-sage animate-vinea-enter">{isEditing ? "更新を保存しました。マイページへ移動します。" : "投稿を保存しました。マイページへ移動します。"}</p>}

      <Button type="submit" size="lg" disabled={status === "submitting" || status === "success"} className="w-full font-display tracking-[.14em]">
        {status === "submitting"
          ? <><Icon name="spinner" size={18} className="animate-spin" />{isEditing ? "更新しています…" : "投稿しています…"}</>
          : status === "success"
            ? <><Icon name="check" size={18} />{isEditing ? "更新しました" : "投稿しました"}</>
            : isEditing ? "更新する" : "投稿する"}
      </Button>
    </form>

    {cropSrc && (
      <PhotoCropModal
        src={cropSrc}
        onCancel={() => setCropSrc(null)}
        onConfirm={(cropped) => { setField("photo")(cropped); setCropSrc(null); }}
      />
    )}
    </>
  );
}

export default Post;
