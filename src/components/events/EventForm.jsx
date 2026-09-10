import React, { useEffect, useState } from "react";
import { Timestamp } from "firebase/firestore";
import { Button, Icon, Modal } from "../ui/index.js";
import { EditableChips } from "../post/EditableChips.jsx";
import { GROUP_THEME_TAGS, EVENT_PAYMENT_OPTIONS, EVENT_AREA_SUGGESTIONS } from "../../data/constants.js";
import { EVENT_CAPACITY_OPTIONS, createEvent, createEventFromGroup, updateEventInfo } from "../../services/events.js";

const inputClass = "mt-1.5 w-full rounded-control border border-line bg-surface px-3.5 py-3 text-[13px] text-ink outline-none placeholder:text-ink-muted/65 focus:border-bordeaux";

function Eyebrow({ children }) {
  return <p className="m-0 text-[9px] font-medium uppercase tracking-[.18em] text-ink-muted">{children}</p>;
}

function CloseButton({ label, onClick }) {
  return <button type="button" aria-label={label} onClick={onClick} className="tap-target -mr-3 -mt-3 inline-flex items-center justify-center text-ink-muted transition hover:text-bordeaux"><Icon name="close" size={18} /></button>;
}

const toDatetimeLocal = (isoOrTimestamp) => {
  const date = isoOrTimestamp?.toDate ? isoOrTimestamp.toDate() : isoOrTimestamp ? new Date(isoOrTimestamp) : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const emptyForm = {
  title: "",
  description: "",
  startAtLocal: "",
  area: "",
  venue: "",
  capacity: "",
  requirements: "",
  byoRules: "",
  budget: "",
  paymentMethod: "free",
  paymentNote: "",
  theme: [],
};

export default function EventForm({ open, onClose, currentUser, sourceGroup = null, editingEvent = null, onCreated = () => {}, onSaved = () => {}, onToast = () => {} }) {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const isEdit = Boolean(editingEvent);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editingEvent) {
      setForm({
        title: editingEvent.title || "",
        description: editingEvent.description || "",
        startAtLocal: toDatetimeLocal(editingEvent.startAt),
        area: editingEvent.area || "",
        venue: editingEvent.venue || "",
        capacity: editingEvent.capacity ? String(editingEvent.capacity) : "",
        requirements: editingEvent.requirements || "",
        byoRules: editingEvent.byoRules || "",
        budget: editingEvent.budget || "",
        paymentMethod: editingEvent.paymentMethod || "free",
        paymentNote: editingEvent.paymentNote || "",
        theme: editingEvent.theme || [],
      });
    } else {
      const businessTheme = currentUser?.accountType === "business"
        ? [...new Set([...(currentUser.handledVarietals || []), ...(currentUser.handledRegions || []), ...(currentUser.handledWineTypes || [])])].slice(0, 5)
        : [];
      setForm({ ...emptyForm, theme: sourceGroup?.theme || businessTheme });
    }
  }, [open, editingEvent, sourceGroup, currentUser]);

  const update = (patch) => { setForm((current) => ({ ...current, ...patch })); setError(""); };

  const submit = async (event) => {
    event.preventDefault();
    if (!currentUser) return;
    const title = form.title.trim();
    const description = form.description.trim();
    const area = form.area.trim();
    const venue = form.venue.trim();
    if (title.length < 2) return setError("タイトルは2文字以上で入力してください。");
    if (!description) return setError("概要を入力してください。");
    if (!form.startAtLocal) return setError("開催日時を選択してください。");
    if (!area) return setError("エリアを入力してください。");
    if (!venue) return setError("会場を入力してください。");

    const startAt = Timestamp.fromDate(new Date(form.startAtLocal));
    const capacity = form.capacity ? Number(form.capacity) : null;

    setSubmitting(true);
    try {
      if (isEdit) {
        await updateEventInfo(editingEvent.id, {
          title,
          description,
          startAt,
          area,
          venue,
          capacity,
          requirements: form.requirements.trim(),
          byoRules: form.byoRules.trim(),
          budget: form.budget.trim(),
          paymentMethod: form.paymentMethod,
          paymentNote: form.paymentNote.trim(),
          theme: form.theme,
        });
        onToast("ワイン会情報を更新しました");
        onSaved();
      } else {
        const fields = {
          title,
          description,
          startAt,
          area,
          venue,
          capacity,
          requirements: form.requirements.trim(),
          byoRules: form.byoRules.trim(),
          budget: form.budget.trim(),
          paymentMethod: form.paymentMethod,
          paymentNote: form.paymentNote.trim(),
          theme: form.theme,
        };
        const ref = sourceGroup
          ? await createEventFromGroup({ group: sourceGroup, currentUser, fields })
          : await createEvent({ ...fields, host: currentUser });
        onToast(`「${title}」を作成しました`);
        onCreated(ref.id);
      }
    } catch (err) {
      console.error("ワイン会の保存に失敗しました:", err);
      setError("保存できませんでした。");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} labelledBy="event-form-title" className="max-h-[90%]">
      <form onSubmit={submit}>
        <div className="flex items-start justify-between">
          <div>
            <Eyebrow>{isEdit ? "Edit event" : "New event"}</Eyebrow>
            <h3 id="event-form-title" className="mt-1.5 font-display text-[18px] font-semibold text-bordeaux">{isEdit ? "ワイン会を編集" : "ワイン会を作る"}</h3>
          </div>
          <CloseButton label="閉じる" onClick={onClose} />
        </div>

        {sourceGroup && !isEdit && (
          <p className="mt-3 rounded-control border border-champagne/40 bg-champagne/10 px-3.5 py-2.5 text-[10.5px] leading-[1.7] text-ink">
            「{sourceGroup.name}」のメンバー{(sourceGroup.memberIds || []).length}人が自動的に参加者になります。
          </p>
        )}

        <div className="mt-4 space-y-3.5">
          <label className="block text-[10px] font-medium text-ink">タイトル
            <input value={form.title} onChange={(event) => update({ title: event.target.value })} maxLength={40} placeholder="例：ブルゴーニュの夜" className={inputClass} />
          </label>
          <label className="block text-[10px] font-medium text-ink">概要
            <textarea value={form.description} onChange={(event) => update({ description: event.target.value })} maxLength={300} rows={3} placeholder="どんな会にしたいか書きましょう" className={`${inputClass} resize-none`} />
          </label>
          <label className="block text-[10px] font-medium text-ink">開催日時
            <input type="datetime-local" value={form.startAtLocal} onChange={(event) => update({ startAtLocal: event.target.value })} className={inputClass} />
          </label>
          <label className="block text-[10px] font-medium text-ink">エリア
            <input value={form.area} onChange={(event) => update({ area: event.target.value })} maxLength={30} placeholder="例：東京・清澄白河" className={inputClass} />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {EVENT_AREA_SUGGESTIONS.map((area) => (
                <button key={area} type="button" onClick={() => update({ area })} className="rounded-pill border border-line bg-surface-muted px-2.5 py-1 text-[9px] text-ink-muted transition hover:border-bordeaux/30 hover:text-bordeaux">{area}</button>
              ))}
            </div>
          </label>
          <label className="block text-[10px] font-medium text-ink">会場
            <input value={form.venue} onChange={(event) => update({ venue: event.target.value })} maxLength={60} placeholder="例：ワインバー○○" className={inputClass} />
          </label>
          <label className="block text-[10px] font-medium text-ink">定員
            <select value={form.capacity} onChange={(event) => update({ capacity: event.target.value })} className={inputClass}>
              <option value="">上限なし</option>
              {EVENT_CAPACITY_OPTIONS.map((n) => <option key={n} value={n}>{n}人</option>)}
            </select>
          </label>
          <label className="block text-[10px] font-medium text-ink">参加条件
            <textarea value={form.requirements} onChange={(event) => update({ requirements: event.target.value })} maxLength={140} rows={2} placeholder="例：初心者歓迎・経験不問" className={`${inputClass} resize-none`} />
          </label>
          <label className="block text-[10px] font-medium text-ink">持ち込み条件
            <textarea value={form.byoRules} onChange={(event) => update({ byoRules: event.target.value })} maxLength={140} rows={2} placeholder="例：1本持ち寄り歓迎" className={`${inputClass} resize-none`} />
          </label>
          <label className="block text-[10px] font-medium text-ink">予算目安
            <input value={form.budget} onChange={(event) => update({ budget: event.target.value })} maxLength={40} placeholder="例：5,000円前後" className={inputClass} />
          </label>
          <label className="block text-[10px] font-medium text-ink">支払い方法
            <select value={form.paymentMethod} onChange={(event) => update({ paymentMethod: event.target.value })} className={inputClass}>
              {EVENT_PAYMENT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
          <label className="block text-[10px] font-medium text-ink">支払いに関する補足（任意）
            <input value={form.paymentNote} onChange={(event) => update({ paymentNote: event.target.value })} maxLength={80} placeholder="外部決済のURLなど" className={inputClass} />
          </label>
          <div className="block text-[10px] font-medium text-ink">テーマ
            <div className="mt-1.5"><EditableChips label="テーマ" values={form.theme} onChange={(values) => update({ theme: values })} suggestions={GROUP_THEME_TAGS} limit={5} /></div>
          </div>
        </div>

        {error && <p role="alert" className="mt-3 text-[10px] leading-[1.6] text-bordeaux">{error}</p>}

        <div className="mt-5 flex gap-2">
          <Button type="button" variant="ghost" onClick={onClose} className="flex-1 border border-line">キャンセル</Button>
          <Button type="submit" disabled={submitting} className="flex-[1.4]">{isEdit ? "保存する" : "作成する"}</Button>
        </div>
      </form>
    </Modal>
  );
}
