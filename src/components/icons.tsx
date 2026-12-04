import type { ReactNode } from "react";

interface IconProps {
  size?: number;
}

function Svg({ size = 18, children }: IconProps & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

export function IconHome({ size }: IconProps) {
  return <Svg size={size}><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1Z" /></Svg>;
}
export function IconClipboard({ size }: IconProps) {
  return <Svg size={size}><rect x="6" y="4" width="12" height="16" rx="2" /><path d="M9 4.5h6v2H9zM8 11h8M8 15h5" /></Svg>;
}
export function IconUsers({ size }: IconProps) {
  return <Svg size={size}><circle cx="9" cy="9" r="3" /><circle cx="16" cy="10" r="2.2" /><path d="M4.5 18c.6-2.4 2.4-3.5 4.5-3.5s3.9 1.1 4.5 3.5M14 14.6c1.4-.4 2.8.2 3.6 1.6" /></Svg>;
}
export function IconCalendar({ size }: IconProps) {
  return <Svg size={size}><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3.5V7M16 3.5V7M4 10h16" /></Svg>;
}
export function IconCard({ size }: IconProps) {
  return <Svg size={size}><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18" /></Svg>;
}
export function IconBox({ size }: IconProps) {
  return <Svg size={size}><path d="M4 8 12 4l8 4-8 4-8-4Z" /><path d="M4 8v8l8 4 8-4V8M12 12v8" /></Svg>;
}
export function IconBars({ size }: IconProps) {
  return <Svg size={size}><path d="M5 19V11M10 19V7M15 19v-5M20 19V5" /></Svg>;
}
export function IconSpark({ size }: IconProps) {
  return <Svg size={size}><path d="M12 3.5 13.4 9 19 10.2 13.4 11.6 12 17.2 10.6 11.6 5 10.2 10.6 9Z" /><path d="M18 14.5 18.6 16.4 20.5 17 18.6 17.6 18 19.5 17.4 17.6 15.5 17 17.4 16.4Z" /></Svg>;
}
export function IconBell({ size }: IconProps) {
  return <Svg size={size}><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2H4.5L6 16Z" /><path d="M10 18a2 2 0 0 0 4 0" /></Svg>;
}
export function IconSearch({ size }: IconProps) {
  return <Svg size={size}><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></Svg>;
}
export function IconPlus({ size }: IconProps) {
  return <Svg size={size}><path d="M12 5v14M5 12h14" /></Svg>;
}
export function IconCheck({ size }: IconProps) {
  return <Svg size={size}><path d="m5 12 5 5L20 7" /></Svg>;
}
export function IconSwap({ size }: IconProps) {
  return <Svg size={size}><path d="M7 7h11l-3-3M17 17H6l3 3" /></Svg>;
}
export function IconMore({ size }: IconProps) {
  return (
    <Svg size={size}>
      <circle cx="6" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </Svg>
  );
}
export function IconPlane({ size }: IconProps) {
  return <Svg size={size}><path d="M3 12 21 4l-6 16-3-6-9-2Z" /></Svg>;
}
export function IconGear({ size }: IconProps) {
  return <Svg size={size}><circle cx="12" cy="12" r="3" /><path d="M12 3.5v2.2M12 18.3V20.5M4.8 6.8l1.6 1.6M17.6 15.6l1.6 1.6M3.5 12h2.2M18.3 12h2.2M4.8 17.2l1.6-1.6M17.6 8.4l1.6-1.6" /></Svg>;
}
export function IconArrow({ size }: IconProps) {
  return <Svg size={size}><path d="M5 12h14M13 6l6 6-6 6" /></Svg>;
}
export function IconBack({ size }: IconProps) {
  return <Svg size={size}><path d="M15 5 8 12l7 7M9 12h11" /></Svg>;
}
export function IconList({ size }: IconProps) {
  return (
    <Svg size={size}>
      <path d="M9 7h10M9 12h10M9 17h10" />
      <circle cx="5" cy="7" r="1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="17" r="1" fill="currentColor" stroke="none" />
    </Svg>
  );
}
export function IconShare({ size }: IconProps) {
  return <Svg size={size}><circle cx="7" cy="12" r="2" /><circle cx="16" cy="7" r="2" /><circle cx="16" cy="17" r="2" /><path d="m9 11 5-3M9 13l5 3" /></Svg>;
}
