import React from "react";

const iconPaths = {
  flash: <path d="M13.4 2 5.8 13h5.4L10.5 22l7.7-11h-5.5L13.4 2Z" />,
  camera: <><path d="M4 7h3l1.5-2h7L17 7h3v12H4V7Z" /><circle cx="12" cy="13" r="3.5" /></>,
  warning: <><path d="M12 3 2.8 20h18.4L12 3Z" /><path d="M12 9v5M12 17h.01" /></>,
};

export function ScannerIcon({ name, size = 24, className }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {iconPaths[name] || iconPaths.camera}
    </svg>
  );
}

export function FocusFrame({ active = false, dimmed = false }) {
  const corner = "absolute h-8 w-8 border-white transition duration-300";
  return (
    <div className={`absolute left-1/2 top-[132px] z-10 h-[318px] w-[274px] -translate-x-1/2 transition duration-300 ${dimmed ? "opacity-35" : "opacity-100"}`} aria-hidden="true">
      <span className={`${corner} left-0 top-0 rounded-tl-[14px] border-l-2 border-t-2`} />
      <span className={`${corner} right-0 top-0 rounded-tr-[14px] border-r-2 border-t-2`} />
      <span className={`${corner} bottom-0 left-0 rounded-bl-[14px] border-b-2 border-l-2`} />
      <span className={`${corner} bottom-0 right-0 rounded-br-[14px] border-b-2 border-r-2`} />
      <span className={`absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-champagne to-transparent shadow-[0_0_12px_3px_rgba(194,163,107,.72)] ${active ? "animate-vinea-scan" : "opacity-80"}`} />
    </div>
  );
}

