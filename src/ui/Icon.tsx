/**
 * Icônes au trait (24 × 24), dessinées pour l'app : style fin, net, géométrique.
 */
import type { SVGProps } from 'react'

const PATHS = {
  // Onglets
  home: 'M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-5h4v5',
  chart: 'M4 4v16h16M7 15l4-4 3 3 6-7',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  command: 'M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6Z',
  keyboard: 'M3 7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7ZM7 10h.01M11 10h.01M15 10h.01M7 14h10',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 12h.01',
  crown: 'M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8Z',
  star: 'M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 17l-5.6 3 1.3-6.2L3 9.5l6.3-.7L12 3Z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4',
  chest: 'M4 10h16v9H4zM4 10l2-5h12l2 5M12 13v2M9 10V5M15 10V5',
  skip: 'M6 5l9 7-9 7V5ZM18 5v14',
  today: 'M4 20h16M6 20V10M10 20V10M14 20V10M18 20V10M3 10h18M12 3l9 5H3l9-5Z',
  dumbbell: 'M3 10v4M6 7v10M9 9v6M9 12h6M15 9v6M18 7v10M21 10v4',
  scale: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM8 9a4 4 0 0 1 8 0M12 9l1.6-2.2',
  handstand: 'M12 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM12 16v-6M12 10l-3-6M12 10l3-6M12 14l-4 3.5M12 14l4 3.5M6.5 20h3M14.5 20h3',
  laurel:
    'M12 21c-4.5-1.5-7-5.5-7-10M12 21c4.5-1.5 7-5.5 7-10M6.2 15.5c-1.7.2-3-.6-3.6-2 1.6-.4 3 .2 3.6 2ZM5.2 11.3c-1.6-.3-2.6-1.4-2.7-2.9 1.6 0 2.7.9 2.7 2.9ZM5.6 7.3C4.5 6.2 4.3 4.8 5 3.4c1.2.9 1.4 2.4.6 3.9ZM17.8 15.5c1.7.2 3-.6 3.6-2-1.6-.4-3 .2-3.6 2ZM18.8 11.3c1.6-.3 2.6-1.4 2.7-2.9-1.6 0-2.7.9-2.7 2.9ZM18.4 7.3c1.1-1.1 1.3-2.5.6-3.9-1.2.9-1.4 2.4-.6 3.9Z',
  // Actions
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  check: 'M5 12.5l4.2 4.2L19 7',
  close: 'M6 6l12 12M18 6L6 18',
  chevronRight: 'M9 5l7 7-7 7',
  chevronLeft: 'M15 5l-7 7 7 7',
  chevronDown: 'M5 9l7 7 7-7',
  calendar: 'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7ZM4 10h16M8 3v4M16 3v4',
  settings:
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z',
  timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM12 9v4l2.5 1.5M9.5 2h5',
  play: 'M7 4.5v15l13-7.5-13-7.5Z',
  pause: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z',
  stop: 'M6 6h12v12H6z',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  swap: 'M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v6M12 7.5v.5',
  flame: 'M12 21c3.9 0 6.5-2.6 6.5-6.2 0-3.9-3.2-6.3-4.3-10.3-2.3 1.7-3.4 4-3.3 6.3-1.3-.6-2.1-1.8-2.3-3.1C6.4 9.5 5.5 11.8 5.5 14.8 5.5 18.4 8.1 21 12 21Z',
  trophy: 'M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4ZM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7l1-8Z',
  volume: 'M4 9v6h4l5 4V5L8 9H4ZM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12',
  mute: 'M4 9v6h4l5 4V5L8 9H4ZM17 9l5 5M22 9l-5 5',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9ZM10.3 21a1.9 1.9 0 0 0 3.4 0',
  download: 'M12 4v12M7 11l5 5 5-5M5 20h14',
  upload: 'M12 20V8M7 13l5-5 5 5M5 4h14',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  edit: 'M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  shield: 'M12 21s8-3.5 8-10V5l-8-3-8 3v6c0 6.5 8 10 8 10Z',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z',
  arrowUp: 'M12 19V5M6 11l6-6 6 6',
  arrowDown: 'M12 5v14M6 13l6 6 6-6',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z',
  protein: 'M7 3h10l-1 5H8L7 3ZM8 8c-2 2-2 5-1 8l1 5h8l1-5c1-3 1-6-1-8',
  shake: 'M7 7h10l-1.5 14h-7L7 7ZM6 7h12M12 7V3l3-1',
  column: 'M5 4h14M6 6h12M7 6v13M10 6v13M14 6v13M17 6v13M6 19h12M5 21h14',
  lock: 'M6 11h12v10H6V11ZM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11',
  refresh: 'M20 11A8 8 0 0 0 6.3 6.3L4 8.5M4 4v4.5h4.5M4 13a8 8 0 0 0 13.7 4.7l2.3-2.2M20 20v-4.5h-4.5',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 22, weight = 1.6, ...rest }: { name: IconName; size?: number; weight?: number } & Omit<SVGProps<SVGSVGElement>, "stroke">) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
