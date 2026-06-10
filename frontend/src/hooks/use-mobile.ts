import * as React from "react"

const MOBILE_BREAKPOINT = 768
const mobileMediaQuery = `(max-width: ${String(MOBILE_BREAKPOINT - 1)}px)`

const subscribe = (onStoreChange: () => void): (() => void) => {
  const mediaQueryList = window.matchMedia(mobileMediaQuery)
  mediaQueryList.addEventListener("change", onStoreChange)

  return () => {
    mediaQueryList.removeEventListener("change", onStoreChange)
  }
}

const getSnapshot = (): boolean => window.matchMedia(mobileMediaQuery).matches
const getServerSnapshot = (): boolean => false

export function useIsMobile(): boolean {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
