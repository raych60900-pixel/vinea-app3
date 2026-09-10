import React from "react";
import { cn } from "./cn";

const paths = {
  wine: <><path d="M9 3h6l-.7 5.1a4.35 4.35 0 0 1-8.6 0L5 3h4Z" /><path d="M12 12.5V21M8.5 21h7" /><path d="M6.2 7.5h11.6" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.2 4.2" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  users: <><circle cx="9" cy="8" r="3" /><path d="M3.5 19v-1.2A5.5 5.5 0 0 1 9 12.3a5.5 5.5 0 0 1 5.5 5.5V19" /><path d="M15 5.5a3 3 0 0 1 0 5.8M17 13.3a4.6 4.6 0 0 1 3.5 4.5V19" /></>,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4.5 21a7.5 7.5 0 0 1 15 0" /></>,
  bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 8.5h18C21 16 18 16 18 9Z" /><path d="M10 21h4" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.8 1.8 0 0 0 .35 2l.05.05-2.75 2.75-.05-.05a1.8 1.8 0 0 0-2-.35 1.8 1.8 0 0 0-1.1 1.65V21h-3.8v-.05A1.8 1.8 0 0 0 9 19.3a1.8 1.8 0 0 0-2 .35l-.05.05-2.75-2.75.05-.05a1.8 1.8 0 0 0 .35-2A1.8 1.8 0 0 0 2.95 13H3V9.2h-.05A1.8 1.8 0 0 0 4.6 8a1.8 1.8 0 0 0-.35-2l-.05-.05L6.95 3.2 7 3.25a1.8 1.8 0 0 0 2 .35A1.8 1.8 0 0 0 10.1 2H14v.05A1.8 1.8 0 0 0 15 3.7a1.8 1.8 0 0 0 2-.35l.05-.05 2.75 2.75-.05.05a1.8 1.8 0 0 0-.35 2A1.8 1.8 0 0 0 21.05 9H21v4h.05A1.8 1.8 0 0 0 19.4 15Z" /></>,
  filter: <><path d="M4 6h16M7 12h10M10 18h4" /><circle cx="8" cy="6" r="1" fill="currentColor" stroke="none" /><circle cx="15" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="18" r="1" fill="currentColor" stroke="none" /></>,
  close: <path d="m5 5 14 14M19 5 5 19" />,
  chevronRight: <path d="m9 5 7 7-7 7" />,
  location: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  bookmark: <path d="M6 3h12v18l-6-4-6 4V3Z" />,
  more: <><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none" /></>,
  star: <path d="m12 2.8 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9L6.4 20l1.1-6.2L3 9.4l6.2-.9L12 2.8Z" />,
  check: <path d="m5 12 4.2 4.2L19 6.5" />,
  error: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 17h.01" /></>,
  spinner: <path d="M21 12a9 9 0 1 1-3-6.7" />,
  home: <><path d="M4 11.5 12 4l8 7.5" /><path d="M6 10v9.5h12V10" /><path d="M10 19.5V14h4v5.5" /></>,
  grid: <><rect x="3.5" y="3.5" width="6" height="6" rx="1" /><rect x="14.5" y="3.5" width="6" height="6" rx="1" /><rect x="3.5" y="14.5" width="6" height="6" rx="1" /><rect x="14.5" y="14.5" width="6" height="6" rx="1" /></>,
  heart: <path d="M12 20.5s-7.5-4.6-10-9.3C.4 7.9 2.4 4.5 6 4.5c2 0 3.6 1.1 6 3.6 2.4-2.5 4-3.6 6-3.6 3.6 0 5.6 3.4 4 6.7-2.5 4.7-10 9.3-10 9.3Z" />,
  trash: <><path d="M4.5 7h15" /><path d="M9.5 7V4.8c0-.44.36-.8.8-.8h3.4c.44 0 .8.36.8.8V7" /><path d="M6.5 7l.8 12a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9l.8-12" /><path d="M10 11v6M14 11v6" /></>,
  edit: <><path d="M4 20h4.2L18.8 9.4a1.7 1.7 0 0 0 0-2.4l-1.8-1.8a1.7 1.7 0 0 0-2.4 0L4 15.8V20Z" /><path d="M13 6.5 17.5 11" /></>,
  mail: <><rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="m4.5 7 7.5 6 7.5-6" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="16" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /><circle cx="8.2" cy="14.2" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="14.2" r="1" fill="currentColor" stroke="none" /><circle cx="15.8" cy="14.2" r="1" fill="currentColor" stroke="none" /></>,
};

export function Icon({ name, size = 24, className, title, strokeWidth = 1.6, filled = false, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      className={cn("shrink-0", className)}
      {...props}
    >
      {title && <title>{title}</title>}
      {paths[name] || paths.error}
    </svg>
  );
}
