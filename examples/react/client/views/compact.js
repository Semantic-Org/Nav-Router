import { createContext, useContext } from 'react';

// whether the team's lists are drawn close together. the team layout holds it, and the sidebar and
// the pages under the layout read it, since each is rendered inside the layout
export const Compact = createContext(false);
export const useCompact = () => useContext(Compact);
