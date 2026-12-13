import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function base({ size = 18, ...props }: IconProps) {
  return { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, focusable: false, ...props }
}

export const IconArrowLeft = (p: IconProps) => <svg {...base(p)}><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></svg>
export const IconPlus = (p: IconProps) => <svg {...base(p)}><path d="M12 5v14" /><path d="M5 12h14" /></svg>
export const IconMinus = (p: IconProps) => <svg {...base(p)}><path d="M5 12h14" /></svg>
export const IconX = (p: IconProps) => <svg {...base(p)}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
export const IconCheck = (p: IconProps) => <svg {...base(p)}><path d="M20 6 9 17l-5-5" /></svg>
export const IconTrash = (p: IconProps) => <svg {...base(p)}><path d="M3 6h18" /><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /></svg>
export const IconPencil =(p: IconProps) => <svg {...base(p)}><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /><path d="m14.5 5.5 3 3" /></svg>
export const IconSun = (p: IconProps) => <svg {...base(p)}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
export const IconCloud = (p: IconProps) => <svg {...base(p)}><path d="M17.5 19H8a5 5 0 1 1 .9-9.9A6 6 0 0 1 20 11.5a3.8 3.8 0 0 1-2.5 7.5Z" /></svg>
export const IconCloudRain = (p: IconProps) => <svg {...base(p)}><path d="M17.5 15H8a5 5 0 1 1 .9-9.9A6 6 0 0 1 20 7.5 3.8 3.8 0 0 1 17.5 15Z" /><path d="M8 18v3M12 18v3M16 18v3" /></svg>
export const IconCamera = (p: IconProps) => <svg {...base(p)}><path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" /><circle cx="12" cy="13" r="3.5" /></svg>
export const IconDownload = (p: IconProps) => <svg {...base(p)}><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></svg>
export const IconUpload = (p: IconProps) => <svg {...base(p)}><path d="M12 21V9" /><path d="m7 14 5-5 5 5" /><path d="M5 3h14" /></svg>
export const IconShare = (p: IconProps) => <svg {...base(p)}><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" /></svg>
export const IconRefresh = (p: IconProps) => <svg {...base(p)}><path d="M20 12a8 8 0 0 1-14.3 4.9" /><path d="M4 12a8 8 0 0 1 14.3-4.9" /><path d="M18 3v4.5h-4.5M6 21v-4.5h4.5" /></svg>
export const IconAlert = (p: IconProps) => <svg {...base(p)}><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></svg>
export const IconInfo = (p: IconProps) => <svg {...base(p)}><circle cx="12" cy="12" r="9" /><path d="M12 16v-4M12 8h.01" /></svg>
export const IconCalendar = (p: IconProps) => <svg {...base(p)}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></svg>
export const IconMapPin = (p: IconProps) => <svg {...base(p)}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>
export const IconHistory = (p: IconProps) => <svg {...base(p)}><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l3 2" /></svg>
export const IconChart = (p: IconProps) => <svg {...base(p)}><path d="M3 3v18h18" /><path d="M8 17v-5M13 17V8M18 17v-8" /></svg>
export const IconLogout = (p: IconProps) => <svg {...base(p)}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></svg>
export const IconBuilding = (p: IconProps) => <svg {...base(p)}><rect x="4" y="2" width="16" height="20" rx="1.5" /><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01" /></svg>
export const IconBoxes = (p: IconProps) => <svg {...base(p)}><path d="m12 2 9 5v10l-9 5-9-5V7Z" /><path d="m3 7 9 5 9-5M12 12v10" /></svg>
export const IconFileText = (p: IconProps) => <svg {...base(p)}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 13h8M8 17h5" /></svg>
export const IconSheet = (p: IconProps) => <svg {...base(p)}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 12h8v6H8ZM12 12v6M8 15h8" /></svg>
export const IconSave = (p: IconProps) => <svg {...base(p)}><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" /><path d="M17 21v-8H7v8M7 3v5h8" /></svg>
export const IconSearch = (p: IconProps) => <svg {...base(p)}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
export const IconUsers = (p: IconProps) => <svg {...base(p)}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></svg>
export const IconSpinner = ({ className = '', ...p }: IconProps) => <svg {...base(p)} className={`animate-spin ${className}`}><path d="M21 12a9 9 0 1 1-6.2-8.6" /></svg>
