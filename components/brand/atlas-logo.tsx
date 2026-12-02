import { cn } from "@/lib/utils"

/**
 * The Atlas RMS logo, drawn from the approved vectors (the brand page, boards 1 to 3).
 * - "color": navy and teal, on white and light grounds.
 * - "on-dark": white and light teal, on navy (the app's sidebar and phone bar) and dark grounds.
 * - "white" / "navy": one ink, for print.
 */
export type LogoTone = "color" | "on-dark" | "white" | "navy"

const TONES: Record<
  LogoTone,
  { left: string; right: string; atlas: string; rms: string }
> = {
  color: {
    left: "#063b7a",
    right: "#00a99d",
    atlas: "#063b7a",
    rms: "#00a99d",
  },
  "on-dark": {
    left: "#ffffff",
    right: "#2fcabd",
    atlas: "#ffffff",
    rms: "#2fcabd",
  },
  white: {
    left: "#ffffff",
    right: "#ffffff",
    atlas: "#ffffff",
    rms: "#ffffff",
  },
  navy: { left: "#063b7a", right: "#063b7a", atlas: "#063b7a", rms: "#063b7a" },
}

const ATLAS =
  "M76.78 45.0 88.13 16.88H92.57L103.83 45.0H98.03L89.32 21.94H91.3L82.48 45.0ZM82.8 39.75V35.19H97.91V39.75ZM109.34 45.0V17.66H114.60V45.0ZM104.84 30.28V25.68H119.10V30.28ZM121.66 45.0V16.08H126.92V45.0ZM139.22 45.4Q136.58 45.4 134.47 44.08Q132.37 42.76 131.15 40.48Q129.94 38.22 129.94 35.37Q129.94 32.49 131.15 30.21Q132.37 27.94 134.47 26.61Q136.58 25.28 139.22 25.28Q141.3 25.28 142.94 26.13Q144.58 26.98 145.57 28.47Q146.57 29.96 146.64 31.86V38.82Q146.57 40.72 145.59 42.21Q144.61 43.7 142.95 44.55Q141.3 45.4 139.22 45.4ZM140.2 40.56Q142.4 40.56 143.75 39.09Q145.1 37.63 145.1 35.34Q145.1 33.8 144.49 32.62Q143.88 31.45 142.78 30.78Q141.68 30.11 140.21 30.11Q138.77 30.11 137.67 30.78Q136.57 31.45 135.93 32.63Q135.3 33.81 135.3 35.34Q135.3 36.87 135.93 38.05Q136.56 39.23 137.66 39.89Q138.77 40.56 140.2 40.56ZM144.83 45.0V39.81L145.67 35.1L144.83 30.43V25.68H150.04V45.0ZM160.93 45.45Q159.27 45.45 157.7 45.01Q156.13 44.58 154.80 43.78Q153.48 42.99 152.52 41.88L155.65 38.72Q156.64 39.83 157.95 40.40Q159.26 40.98 160.86 40.98Q162.14 40.98 162.80 40.60Q163.47 40.23 163.47 39.51Q163.47 38.72 162.76 38.29Q162.06 37.86 160.95 37.54Q159.84 37.23 158.61 36.86Q157.38 36.5 156.26 35.87Q155.15 35.24 154.45 34.13Q153.75 33.03 153.75 31.28Q153.75 29.43 154.66 28.07Q155.57 26.72 157.24 25.96Q158.91 25.21 161.20 25.21Q163.59 25.21 165.53 26.04Q167.48 26.88 168.74 28.55L165.60 31.71Q164.72 30.65 163.61 30.16Q162.5 29.68 161.25 29.68Q160.07 29.68 159.45 30.03Q158.84 30.39 158.84 31.04Q158.84 31.75 159.54 32.15Q160.24 32.55 161.35 32.84Q162.46 33.15 163.68 33.53Q164.91 33.92 166.01 34.59Q167.13 35.26 167.82 36.39Q168.53 37.51 168.53 39.3Q168.53 42.13 166.48 43.79Q164.43 45.45 160.93 45.45Z"
const RMS =
  "M186.18 33.25V29.02H192.7Q194.7 29.02 195.8 27.99Q196.9 26.97 196.9 25.16Q196.9 23.52 195.81 22.42Q194.73 21.32 192.73 21.32H186.18V16.88H193.2Q195.92 16.88 197.98 17.94Q200.04 19.00 201.18 20.85Q202.32 22.7 202.32 25.08Q202.32 27.55 201.18 29.38Q200.03 31.21 197.95 32.23Q195.87 33.25 193.1 33.25ZM182.19 45.0V16.88H187.64V45.0ZM197.54 45.0 188.26 32.84 193.26 31.28 204.17 45.0ZM208.59 45.0V16.88H212.44L223.82 35.12H221.63L233.0 16.88H236.85V45.0H231.42V26.22L232.49 26.50L224.56 39.24H220.88L212.96 26.50L214.02 26.22V45.0ZM251.54 45.42Q248.14 45.42 245.72 44.25Q243.30 43.09 241.35 40.76L244.95 37.18Q246.20 38.81 247.83 39.71Q249.46 40.61 251.82 40.61Q253.96 40.61 255.21 39.76Q256.46 38.92 256.46 37.44Q256.46 36.17 255.73 35.36Q255.01 34.56 253.83 34.01Q252.65 33.46 251.23 32.99Q249.82 32.53 248.40 31.92Q246.98 31.32 245.81 30.41Q244.63 29.50 243.90 28.09Q243.18 26.68 243.18 24.53Q243.18 21.98 244.43 20.17Q245.67 18.37 247.83 17.41Q249.99 16.46 252.73 16.46Q255.6 16.46 257.92 17.52Q260.24 18.59 261.71 20.32L258.10 23.91Q256.88 22.57 255.57 21.92Q254.26 21.27 252.61 21.27Q250.74 21.27 249.67 22.0Q248.60 22.73 248.60 24.07Q248.60 25.24 249.32 25.96Q250.04 26.68 251.22 27.19Q252.40 27.71 253.82 28.18Q255.24 28.66 256.66 29.28Q258.08 29.9 259.26 30.86Q260.44 31.82 261.15 33.31Q261.88 34.8 261.88 37.01Q261.88 40.93 259.11 43.17Q256.34 45.42 251.54 45.42Z"

function MarkPaths({ tone }: { tone: LogoTone }) {
  const c = TONES[tone]
  return (
    <>
      <path
        d="M32 11 L53 53"
        stroke={c.right}
        strokeWidth={10}
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M11 53 L32 11"
        stroke={c.left}
        strokeWidth={10}
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M32 35 L39.5 50 L24.5 50 Z"
        fill={c.right}
        stroke={c.right}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    </>
  )
}

/** The mark and the name. `height` sets the size; the width follows. */
export function AtlasLogo({
  tone = "color",
  height = 32,
  className,
}: {
  tone?: LogoTone
  height?: number
  className?: string
}) {
  const c = TONES[tone]
  return (
    <svg
      viewBox="0 0 268 64"
      height={height}
      width={(height * 268) / 64}
      role="img"
      aria-label="Atlas RMS"
      className={cn("shrink-0", className)}
    >
      <MarkPaths tone={tone} />
      <path d={ATLAS} fill={c.atlas} />
      <path d={RMS} fill={c.rms} />
    </svg>
  )
}

/** The A alone, where space is short: the collapsed sidebar, the phone bar. */
export function AtlasMark({
  tone = "color",
  size = 32,
  className,
  decorative = false,
}: {
  tone?: LogoTone
  size?: number
  className?: string
  decorative?: boolean
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      {...(decorative
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": "Atlas RMS" })}
    >
      <MarkPaths tone={tone} />
    </svg>
  )
}

/**
 * The mark drawing itself: the left stroke, the right, then the triangle lands. Only for the app
 * starting (sign-in, restoring a session); inside the app, pages use skeletons.
 */
export function AtlasMarkLoader({
  tone = "color",
  size = 64,
  label = "Loading Atlas RMS",
}: {
  tone?: LogoTone
  size?: number
  label?: string
}) {
  const c = TONES[tone]
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role="img"
      aria-label={label}
      className="atlas-loader"
    >
      <path
        className="right"
        d="M32 11 L53 53"
        stroke={c.right}
        strokeWidth={10}
        strokeLinecap="round"
        fill="none"
      />
      <path
        className="left"
        d="M11 53 L32 11"
        stroke={c.left}
        strokeWidth={10}
        strokeLinecap="round"
        fill="none"
      />
      <path
        className="land"
        d="M32 35 L39.5 50 L24.5 50 Z"
        fill={c.right}
        stroke={c.right}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    </svg>
  )
}
