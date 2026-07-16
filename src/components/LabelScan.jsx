import React, { useEffect, useMemo, useState } from "react";
import { Button, Icon, Sheet } from "./ui/index.js";
import { POST_DRAFT_FIXTURE, SCAN_RESULT_FIXTURE } from "../data/fixtures.js";
import scanScene from "../assets/generated/scan-bottle-scene.png";
import { FocusFrame, ScannerIcon } from "./scanner/ScannerVisuals.jsx";

export const SCAN_STATES = Object.freeze({
  PERMISSION: "permission",
  SCANNING: "scanning",
  SUCCESS: "success",
  FAILURE: "failure",
});

const STATE_VALUES = new Set(Object.values(SCAN_STATES));

function FeatureChip({ kind, children }) {
  return (
    <span className="inline-flex min-h-8 items-center gap-1.5 rounded-pill bg-surface-muted px-3 text-[10px] text-ink-muted">
      <span className={`h-2 w-2 rounded-full ${kind === "aroma" ? "bg-bordeaux" : kind === "wood" ? "bg-[#9a7650]" : "bg-champagne"}`} aria-hidden="true" />
      {children}
    </span>
  );
}

function RecognitionPanel({ state, message, onDemo, onRetry }) {
  if (state === SCAN_STATES.SCANNING) {
    return (
      <div className="absolute inset-x-6 bottom-12 rounded-[18px] border border-white/20 bg-black/45 px-5 py-4 text-center text-white backdrop-blur-md" role="status" aria-live="polite">
        <span className="mx-auto mb-2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-champagne/70 bg-black/20 text-champagne"><Icon name="spinner" size={20} className="animate-spin" /></span>
        <p className="font-display text-[15px] font-semibold">ラベルを読み取っています</p>
        <p className="mt-1 text-[10px] text-white/70">ボトルを動かさず、そのままお待ちください</p>
      </div>
    );
  }

  const permission = state === SCAN_STATES.PERMISSION;
  return (
    <div className="absolute inset-x-5 bottom-8 rounded-[22px] border border-line bg-surface/95 p-5 text-center text-ink shadow-sheet backdrop-blur-md" role="alert">
      <span className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-bordeaux/8 text-bordeaux"><ScannerIcon name={permission ? "camera" : "warning"} size={23} /></span>
      <h2 className="font-display text-[18px] font-semibold text-bordeaux">{permission ? "カメラを利用できません" : "ラベルを認識できませんでした"}</h2>
      <p className="mx-auto mt-2 max-w-[290px] text-[11px] leading-5 text-ink-muted">{message || (permission ? "カメラ権限を許可するか、デモ画像でスキャンをお試しください。" : "明るい場所でラベル全体を枠内に合わせ、もう一度お試しください。")}</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={onDemo}>デモで試す</Button>
        <Button onClick={onRetry}>{permission ? "再確認する" : "もう一度"}</Button>
      </div>
    </div>
  );
}

/**
 * Full-frame label scanner.
 * Mount as a direct child of AppFrame so `absolute inset-0` covers the shell.
 */
export default function LabelScan({
  onClose = () => {},
  onCreateRecord = () => {},
  onAddToCellar = () => {},
  onViewDetails,
  initialState = SCAN_STATES.SUCCESS,
  scanResult = SCAN_RESULT_FIXTURE,
  imageSrc = scanScene,
  autoResolve = true,
}) {
  const safeInitialState = STATE_VALUES.has(initialState) ? initialState : SCAN_STATES.SUCCESS;
  const [scanState, setScanState] = useState(safeInitialState);
  const [flashOn, setFlashOn] = useState(false);
  const [added, setAdded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const wine = scanResult?.wine || SCAN_RESULT_FIXTURE.wine;
  const draft = useMemo(() => ({
    ...POST_DRAFT_FIXTURE,
    source: "scan",
    scanResultId: scanResult?.id || null,
    wine,
    photoUrl: imageSrc,
    aromas: [...(wine.aromas || [])],
    tastes: [...(wine.styles || [])],
  }), [imageSrc, scanResult?.id, wine]);

  useEffect(() => {
    setScanState(safeInitialState);
    setErrorMessage("");
    setAdded(false);
  }, [safeInitialState]);

  useEffect(() => {
    if (scanState !== SCAN_STATES.SCANNING || !autoResolve) return undefined;
    const timer = window.setTimeout(() => setScanState(SCAN_STATES.SUCCESS), 1800);
    return () => window.clearTimeout(timer);
  }, [autoResolve, scanState]);

  const startDemo = () => {
    setErrorMessage("");
    setAdded(false);
    setScanState(SCAN_STATES.SCANNING);
  };

  const createRecord = () => onCreateRecord(draft);

  const addToCellar = async () => {
    if (saving || added) return;
    setSaving(true);
    setErrorMessage("");
    try {
      await onAddToCellar(wine, { source: "scan", scanResultId: scanResult?.id || null });
      setAdded(true);
    } catch {
      setErrorMessage("セラーに追加できませんでした。通信状態をご確認ください。");
      setScanState(SCAN_STATES.FAILURE);
    } finally {
      setSaving(false);
    }
  };

  const showDetails = () => {
    if (onViewDetails) onViewDetails(wine);
    else setDetailsOpen(true);
  };

  const successful = scanState === SCAN_STATES.SUCCESS;
  const scanning = scanState === SCAN_STATES.SCANNING;

  return (
    <section className="absolute inset-0 z-40 overflow-hidden bg-[#120b08] font-ui text-white" aria-label="ワインラベルスキャン" data-scan-state={scanState}>
      <img src={imageSrc} alt="スキャン対象のワインボトル" className={`absolute inset-0 h-full w-full object-cover object-[50%_45%] transition duration-500 ${successful ? "scale-[1.01]" : "scale-100"}`} />
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/5 to-black/55" aria-hidden="true" />
      {flashOn && <div className="pointer-events-none absolute inset-0 bg-white/12 mix-blend-screen" aria-hidden="true" />}

      <header className="safe-pt absolute inset-x-0 top-0 z-20 flex min-h-[74px] items-center justify-between px-4 pt-2 text-white">
        <button type="button" onClick={onClose} aria-label="スキャンを閉じる" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/15 backdrop-blur-sm transition active:scale-95"><Icon name="close" size={23} strokeWidth={1.55} /></button>
        <p className="rounded-pill bg-black/15 px-4 py-2 text-[11px] tracking-[.04em] backdrop-blur-sm">ラベルを枠内に合わせてください</p>
        <button type="button" onClick={() => setFlashOn((current) => !current)} aria-label={flashOn ? "フラッシュをオフ" : "フラッシュをオン"} aria-pressed={flashOn} className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full backdrop-blur-sm transition active:scale-95 ${flashOn ? "bg-champagne text-[#24160c]" : "bg-black/15 text-white"}`}><ScannerIcon name="flash" size={24} /></button>
      </header>

      <span className="absolute left-4 top-[78px] rounded-pill border border-white/20 bg-black/25 px-2.5 py-1 text-[8px] tracking-[.18em] text-white/75 backdrop-blur-sm">DEMO CAMERA</span>

      <FocusFrame active={scanning} dimmed={scanState === SCAN_STATES.PERMISSION || scanState === SCAN_STATES.FAILURE} />

      {successful && (
        <div className="scrollbar-none absolute inset-x-0 bottom-0 z-30 max-h-[72dvh] min-h-[405px] overflow-y-auto overscroll-contain rounded-t-[22px] border-t border-line bg-surface px-[18px] pb-5 pt-5 text-ink shadow-sheet motion-safe:animate-vinea-sheet" role="region" aria-live="polite" aria-labelledby="scan-result-title">
          <div className="mx-auto mb-3 h-1 w-9 rounded-pill bg-line" aria-hidden="true" />
          <h1 id="scan-result-title" className="font-display text-[21px] font-semibold leading-[1.35] tracking-[.02em] text-ink">{wine.name}</h1>
          <p className="mt-1 text-[10px] text-ink-muted">{wine.country} / {wine.region}</p>

          <div className="mt-3 flex items-center gap-2" aria-label={`評価 ${wine.rating}、${wine.ratingCount}件`}>
            <Icon name="star" size={19} className="fill-current text-champagne" />
            <strong className="font-display text-xl font-medium text-ink">{wine.rating}</strong>
            <span className="flex gap-0.5 text-champagne" aria-hidden="true">{Array.from({ length: 5 }, (_, index) => <Icon key={index} name="star" size={14} className={index < Math.round(wine.rating) ? "fill-current" : "text-line"} />)}</span>
            <span className="text-[9px] text-ink-muted">({wine.ratingCount})</span>
          </div>

          <p className="mt-3 font-display text-[11.5px] leading-[1.7] text-ink">カシスやブラックベリーの香りに、繊細なタンニンと長い余韻が感じられる一本。</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(wine.aromas || []).slice(0, 2).map((aroma, index) => <FeatureChip key={aroma} kind={index ? "wood" : "aroma"}>{aroma}</FeatureChip>)}
            {(wine.styles || []).slice(0, 1).map((style) => <FeatureChip key={style} kind="finish">{style}</FeatureChip>)}
          </div>

          <div className="mt-4 space-y-2">
            <Button size="lg" className="w-full font-display text-[14px] tracking-[.06em]" onClick={createRecord}>飲んだ記録をつける</Button>
            <Button size="lg" variant="secondary" disabled={saving || added} className="w-full font-display text-[14px] tracking-[.06em]" onClick={addToCellar}>{saving ? "追加しています…" : added ? "セラーに追加済み" : "セラーに追加"}</Button>
            <button type="button" onClick={showDetails} className="flex min-h-11 w-full items-center justify-center gap-1 font-display text-[12px] text-bordeaux transition hover:text-bordeaux-deep">詳細を見る <Icon name="chevronRight" size={14} /></button>
          </div>
        </div>
      )}

      {!successful && <RecognitionPanel state={scanState} message={errorMessage} onDemo={startDemo} onRetry={startDemo} />}

      <Sheet open={detailsOpen} onClose={() => setDetailsOpen(false)} labelledBy="scan-details-title" className="pb-8">
        <div className="flex items-start justify-between gap-4">
          <div><p className="text-[9px] tracking-[.16em] text-champagne">WINE DETAILS</p><h2 id="scan-details-title" className="mt-1 font-display text-xl font-semibold text-bordeaux">{wine.name}</h2></div>
          <button type="button" aria-label="詳細を閉じる" onClick={() => setDetailsOpen(false)} className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted"><Icon name="close" size={18} /></button>
        </div>
        <dl className="mt-5 grid grid-cols-[90px_1fr] gap-x-4 gap-y-3 border-y border-line py-4 text-xs">
          <dt className="text-ink-muted">生産者</dt><dd className="font-display text-ink">{wine.producer || "—"}</dd>
          <dt className="text-ink-muted">産地</dt><dd className="font-display text-ink">{wine.country} / {wine.region}</dd>
          <dt className="text-ink-muted">ヴィンテージ</dt><dd className="font-display text-ink">{wine.vintage || "—"}</dd>
          <dt className="text-ink-muted">認識精度</dt><dd className="font-display text-ink">{Math.round((scanResult?.confidence || 0) * 100)}%</dd>
        </dl>
        <p className="mt-4 text-xs leading-6 text-ink-muted">ラベル認識結果はデモデータです。実際のヴィンテージや生産者情報はボトル表記もあわせてご確認ください。</p>
      </Sheet>
    </section>
  );
}
