import './globals.css';

/**
 * Pass-through so `[site]/[locale]/layout.tsx` can set `<html lang>`.
 * Global CSS stays here. `not-found.tsx` and `global-error.tsx` render their own `<html>`.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
