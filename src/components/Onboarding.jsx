import React, { useEffect, useRef, useState } from "react";
import { AROMA_TAGS } from "../data/constants";
import "./onboarding/Onboarding.css";

const STEP_COUNT = 4;

function VineyardSVG({ step, selectedTags }) {
  const vineGrowth = [0.12, 0.48, 0.82, 1][step] ?? 0;
  const grapeCount = selectedTags?.length ?? 0;
  const branches = [
    "M188 486 C184 430 169 374 132 323 C106 287 79 273 50 260",
    "M188 486 C194 421 211 365 248 326 C275 297 306 285 340 277",
    "M161 378 C132 365 105 371 80 390",
    "M211 379 C239 363 268 365 296 385",
    "M139 331 C119 316 99 310 75 314",
    "M247 329 C268 314 290 310 315 316",
  ];
  const leaves = [
    [50,260,-24],[76,314,18],[82,390,-18],[126,326,24],[139,369,-32],
    [340,277,24],[315,316,-17],[296,385,18],[251,327,-23],[236,369,31],
  ];
  const grapeCenters = [[102,342],[274,345],[73,294],[310,300],[125,392]];

  return (
    <svg className="ob-vineyard" viewBox="0 0 380 520" aria-hidden="true">
      <defs>
        <linearGradient id="ob-paper" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="ob-sky-top" />
          <stop offset="1" className="ob-sky-bottom" />
        </linearGradient>
        <linearGradient id="ob-hill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="ob-hill-top" />
          <stop offset="1" className="ob-hill-bottom" />
        </linearGradient>
        <radialGradient id="ob-grape" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#9c4e62" />
          <stop offset="1" stopColor="#671f32" />
        </radialGradient>
        <filter id="ob-soft-shadow" x="-60%" y="-60%" width="220%" height="220%">
          <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#671f32" floodOpacity=".12" />
        </filter>
      </defs>
      <rect className="ob-sky" width="380" height="520" fill="url(#ob-paper)" />
      <circle className="ob-sun-halo" cx="309" cy="80" r="42" />
      <circle className="ob-sun" cx="309" cy="80" r="3" />
      <path d="M-20 286 C66 245 138 256 206 274 C276 293 331 267 402 239 L402 367 L-20 367Z" fill="url(#ob-hill)" opacity={0.38 + vineGrowth * 0.32} />
      <path className="ob-hill-near" d="M-20 330 C64 287 132 302 196 319 C268 338 332 304 402 280 L402 430 L-20 430Z" opacity={0.28 + vineGrowth * 0.28} />
      {[0,1,2,3,4,5].map((i) => (
        <path key={i} d={`M${18+i*8} ${306+i*14} C112 ${280+i*16} 249 ${340+i*12} ${365-i*8} ${286+i*12}`} className="ob-field-line" style={{ "--delay": `${180 + i * 70}ms`, opacity: vineGrowth }} />
      ))}
      <path d={branches[0]} className="ob-vine ob-vine-main" pathLength="1" style={{ "--growth": vineGrowth }} />
      <path d={branches[1]} className="ob-vine ob-vine-main" pathLength="1" style={{ "--growth": vineGrowth, "--delay": "100ms" }} />
      {branches.slice(2).map((d, i) => (
        <path key={d} d={d} className="ob-vine ob-vine-branch" pathLength="1" style={{ "--growth": Math.max(0, (vineGrowth - .25) / .75), "--delay": `${240 + i * 90}ms` }} />
      ))}
      {leaves.map(([cx, cy, rotate], i) => (
        <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx="10" ry="4.7" transform={`rotate(${rotate} ${cx} ${cy})`} className="ob-leaf" style={{ "--leaf-opacity": vineGrowth > .42 ? .48 + (i % 2) * .13 : 0, "--delay": `${440 + i * 55}ms` }} />
      ))}
      {grapeCenters.slice(0, grapeCount).map(([cx, cy], groupIndex) => (
        <g key={`${cx}-${cy}`} className="ob-grape-cluster" style={{ "--delay": `${groupIndex * 70}ms` }} filter="url(#ob-soft-shadow)">
          {[[0,0],[-6,7],[6,7],[-3,14],[4,14],[1,21]].map(([x,y], i) => (
            <circle key={i} cx={cx+x} cy={cy+y} r="4" fill="url(#ob-grape)" opacity={.92 - i * .035} />
          ))}
          <path d={`M${cx} ${cy-2} q3 -7 8 -8`} fill="none" stroke="#768271" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      ))}
      <path d="M0 466 C75 449 120 462 190 456 C257 450 311 439 380 451" fill="none" stroke="#c2a36b" strokeWidth=".7" opacity=".24" />
      <g className="ob-glass-silhouette">
        <path d="M42 82 C42 119 51 137 68 142 C85 137 94 119 94 82 Z" />
        <path d="M68 142 L68 181 M53 183 C61 179 75 179 83 183" />
      </g>
    </svg>
  );
}

function Progress({ step }) {
  return (
    <div className="ob-progress" aria-label={`${step + 1} / ${STEP_COUNT}`}>
      {Array.from({ length: STEP_COUNT }, (_, index) => (
        <span key={index} className={index === step ? "is-current" : index < step ? "is-complete" : ""} />
      ))}
    </div>
  );
}

function Onboarding({ onComplete }) {
  const [step, setStep] = useState(0);
  const [selectedTags, setSelectedTags] = useState([]);
  const [transitioning, setTransitioning] = useState(false);
  const timeoutRef = useRef(null);

  useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

  const transitionTo = (next) => {
    setTransitioning(true);
    timeoutRef.current = window.setTimeout(() => {
      setStep(next);
      setTransitioning(false);
    }, 260);
  };

  const goNext = () => transitionTo(Math.min(step + 1, STEP_COUNT - 1));
  const finish = () => {
    setTransitioning(true);
    timeoutRef.current = window.setTimeout(() => onComplete(selectedTags), 360);
  };
  const toggleTag = (tag) => {
    setSelectedTags((current) => current.includes(tag)
      ? current.filter((item) => item !== tag)
      : current.length < 5 ? [...current, tag] : current);
  };

  return (
    <section className={`ob-shell ob-step-${step}`} data-step={step} aria-label="Vinèa オンボーディング">
      <VineyardSVG step={step} selectedTags={selectedTags} />
      <div className="ob-arch" aria-hidden="true"><span /></div>
      <div className="ob-topline">
        <span className="ob-wordmark">Vinèa</span>
        <span className="ob-step-count">0{step + 1}&nbsp; / &nbsp;0{STEP_COUNT}</span>
      </div>

      <div className={`ob-stage ${transitioning ? "is-leaving" : "is-entering"}`} key={step}>
        {step === 0 && (
          <div className="ob-panel ob-intro">
            <p className="ob-eyebrow">A PRIVATE CLUB FOR WINE LOVERS</p>
            <h1>余韻から、<br />人とつながる。</h1>
            <p className="ob-lead">この場所でしか出会えなかった誰かと。<br />ワインの記憶を、静かに重ねていく。</p>
            <button className="ob-button ob-button-primary" onClick={goNext}>はじめる <span aria-hidden="true">→</span></button>
          </div>
        )}

        {step === 1 && (
          <div className="ob-panel ob-concept">
            <p className="ob-eyebrow">OUR PHILOSOPHY</p>
            <h2>ワインという共通言語で、<br />感性がつながる。</h2>
            <div className="ob-rule" />
            <p className="ob-copy">恋愛や友情のラベルにとらわれず、飲んだワインの記録と余韻が、あなたの感性そのものとして相手に届く。</p>
            <p className="ob-copy">葡萄畑のように、関係がゆっくり芽吹いていく場所です。</p>
            <button className="ob-button ob-button-primary" onClick={goNext}>つぎへ <span aria-hidden="true">→</span></button>
          </div>
        )}

        {step === 2 && (
          <div className="ob-panel ob-aromas">
            <p className="ob-eyebrow">YOUR SENSIBILITY</p>
            <h2>好きな香りを、<br />5つまで選んでください。</h2>
            <p className="ob-hint">選ぶたび、あなたの畑に葡萄が実ります。</p>
            <div className="ob-chips" role="group" aria-label="好きな香り">
              {AROMA_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button key={tag} type="button" className={`ob-chip ${active ? "is-selected" : ""}`} aria-pressed={active} onClick={() => toggleTag(tag)}>
                    <span aria-hidden="true">{active ? "✓" : "+"}</span>{tag}
                  </button>
                );
              })}
            </div>
            <div className="ob-selection-status" aria-live="polite">
              <span>{selectedTags.length} / 5</span>
              <span>{selectedTags.length ? `${selectedTags.length}つの香りが根付きました` : "最初の香りを選んでください"}</span>
            </div>
            <button className="ob-button ob-button-primary" onClick={goNext} disabled={!selectedTags.length}>つぎへ <span aria-hidden="true">→</span></button>
          </div>
        )}

        {step === 3 && (
          <div className="ob-panel ob-complete">
            <div className="ob-seal" aria-hidden="true"><span>V</span></div>
            <p className="ob-eyebrow">WELCOME TO VINÈA</p>
            <h2>あなたの畑が、<br />広がりはじめます。</h2>
            <p className="ob-lead">記録するたびに蔓が伸び、共鳴する誰かの灯が見える。最初の一杯を、セラーに。</p>
            <div className="ob-selected-list" aria-label="選択した香り">
              {selectedTags.map((tag) => <span key={tag}>{tag}</span>)}
            </div>
            <button className="ob-button ob-button-primary" onClick={finish}>セラーへ <span aria-hidden="true">→</span></button>
          </div>
        )}
      </div>

      <div className="ob-footer"><Progress step={step} /><span>Modern Wine Editorial</span></div>
    </section>
  );
}

export default Onboarding;
