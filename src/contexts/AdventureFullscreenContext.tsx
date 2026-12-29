'use client';

import React, { createContext, useContext, useState } from 'react';

interface AdventureFullscreenContextValue {
  isFullscreenGame: boolean;
  setFullscreenGame: (active: boolean) => void;
}

const AdventureFullscreenContext = createContext<AdventureFullscreenContextValue>({
  isFullscreenGame: false,
  setFullscreenGame: () => {},
});

export function AdventureFullscreenProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isFullscreenGame, setFullscreenGame] = useState(false);

  return (
    <AdventureFullscreenContext.Provider
      value={{ isFullscreenGame, setFullscreenGame }}
    >
      {children}
    </AdventureFullscreenContext.Provider>
  );
}

export function useAdventureFullscreen() {
  return useContext(AdventureFullscreenContext);
}
