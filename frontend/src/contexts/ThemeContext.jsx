import { createContext, useContext, useEffect, useState } from 'react'

const ThemeContext = createContext({ theme: 'light', toggleTheme: () => {} })

const STORAGE_KEY = 'rmn:dashboard-theme'

/**
 * Dashboard theme provider. Light is the default; dark is opt-in via the
 * toggle in the dashboard sidebar. Persisted to localStorage so the
 * preference sticks across sessions.
 *
 * The theme is exposed two ways at once:
 *   1. A `data-theme="dark"` attribute on <html>, so CSS variables in
 *      `index.css` flip the dashboard palette with no JS rerender.
 *   2. A `theme` value from `useTheme()`, for components that need to
 *      branch on it directly (icon swaps etc.).
 */
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'light'
    return localStorage.getItem(STORAGE_KEY) || 'light'
  })

  useEffect(() => {
    if (typeof document === 'undefined') return
    document.documentElement.setAttribute('data-theme', theme)
    try { localStorage.setItem(STORAGE_KEY, theme) } catch { /* private mode */ }
  }, [theme])

  const toggleTheme = () => {
    // Snap the palette over instead of letting per-element color transitions
    // fade it in. We add a marker class on <html>, flip the theme, then drop
    // the class on the next frame.
    if (typeof document !== 'undefined') {
      document.documentElement.classList.add('theme-flipping')
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.documentElement.classList.remove('theme-flipping')
        })
      })
    }
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => useContext(ThemeContext)
