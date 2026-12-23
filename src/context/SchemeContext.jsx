import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { SchemesData } from '../api/schemesData';

const SchemeContext = createContext();

/** Single source of the scheme catalogue: bundled data at once, database rows when they arrive. */
export function SchemeProvider({ children }) {
  const [schemes, setSchemes] = useState(() => SchemesData.getBundledSchemes());
  const [loading, setLoading] = useState(true);

  const refreshSchemes = useCallback(async () => {
    const data = await SchemesData.fetchAllSchemes();
    setSchemes(data);
    setLoading(false);
    return data;
  }, []);

  useEffect(() => {
    refreshSchemes();
  }, [refreshSchemes]);

  const value = useMemo(() => ({ schemes, loading, refreshSchemes }), [schemes, loading, refreshSchemes]);
  return <SchemeContext.Provider value={value}>{children}</SchemeContext.Provider>;
}

export function useSchemes() {
  return useContext(SchemeContext);
}
