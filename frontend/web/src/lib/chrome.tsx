import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

/**
 * "Bare" mode hides the website header, footer and floating buttons, so a workspace
 * (the partner extranet) can use the whole screen with its own sidebar and top bar.
 */
const Ctx = createContext<{ bare: boolean; setBare: (v: boolean) => void }>({ bare: false, setBare: () => {} });

export function ChromeProvider({ children }: { children: ReactNode }) {
  const [bare, setBare] = useState(false);
  return <Ctx.Provider value={{ bare, setBare }}>{children}</Ctx.Provider>;
}

export const useChrome = () => useContext(Ctx);

/** Hide the website header/footer while the calling component is on screen. */
export function useBareChrome() {
  const { setBare } = useContext(Ctx);
  useEffect(() => {
    setBare(true);
    return () => setBare(false);
  }, [setBare]);
}
