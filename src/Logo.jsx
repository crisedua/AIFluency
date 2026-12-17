// Marca: una ruta que sale de un punto y llega a un destello.
export default function Logo({ size = 30 }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="logo-fondo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7c6cf2" />
          <stop offset="1" stopColor="#3f9af5" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#logo-fondo)" />
      <path
        d="M9 23.5H17.5A4 4 0 0 0 17.5 15.5H14.5A3.5 3.5 0 0 1 14.5 8.5H17.5"
        fill="none"
        stroke="#fff"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="23.5" r="2.6" fill="#fff" />
      <path d="M23.5 4l1.2 3.3 3.3 1.2-3.3 1.2-1.2 3.3-1.2-3.3L19 8.5l3.3-1.2z" fill="#fff" />
    </svg>
  )
}
