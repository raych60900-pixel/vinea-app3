import React from "react";
import { tasteAxisMeta } from "./data.js";

const CENTER = 100;
const RADIUS = 58;
const LABEL_RADIUS = 79;

const polar = (index, radius) => {
  const angle = (-90 + index * 60) * Math.PI / 180;
  return [CENTER + Math.cos(angle) * radius, CENTER + Math.sin(angle) * radius];
};

const pointsForRadius = (radius) => tasteAxisMeta.map((_, index) => polar(index, radius).join(",")).join(" ");

export function TasteRadar({ axes }) {
  const values = tasteAxisMeta.map(({ key }) => Math.max(0, Math.min(5, Number(axes?.[key]) || 0)));
  const dataPoints = values.map((value, index) => polar(index, RADIUS * value / 5));
  const polygon = dataPoints.map((point) => point.join(",")).join(" ");

  return (
    <svg viewBox="0 0 200 200" className="h-[190px] w-full overflow-visible" role="img" aria-label={tasteAxisMeta.map((axis, index) => `${axis.label} ${values[index].toFixed(1)}`).join("、")}>
      {Array.from({ length: 5 }, (_, index) => (
        <polygon key={index} points={pointsForRadius(RADIUS * (index + 1) / 5)} fill="none" stroke="#e8e1df" strokeWidth={index === 4 ? 1 : 0.7} />
      ))}
      {tasteAxisMeta.map((axis, index) => {
        const [x, y] = polar(index, RADIUS);
        return <line key={axis.key} x1={CENTER} y1={CENTER} x2={x} y2={y} stroke="#e8e1df" strokeWidth=".75" />;
      })}
      <polygon points={polygon} fill="rgba(139,52,77,.38)" stroke="#8b344d" strokeWidth="1.5" strokeLinejoin="round" className="animate-vinea-fade" />
      {dataPoints.map(([x, y], index) => <circle key={tasteAxisMeta[index].key} cx={x} cy={y} r="2.2" fill="#671f32" />)}
      {tasteAxisMeta.map((axis, index) => {
        const [x, y] = polar(index, LABEL_RADIUS);
        const anchor = index === 0 || index === 3 ? "middle" : index === 1 || index === 2 ? "start" : "end";
        const dy = index === 0 ? -1 : index === 3 ? 7 : 3;
        return <text key={axis.key} x={x} y={y + dy} textAnchor={anchor} fill="#4a4142" fontSize="9" fontFamily="Shippori Mincho, serif">{axis.shortLabel || axis.label}</text>;
      })}
    </svg>
  );
}

