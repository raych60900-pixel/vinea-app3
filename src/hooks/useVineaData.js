import { useCallback, useMemo, useState } from "react";
import { getDefaultStorage } from "../services/storage.js";
import { selectCellarStats, selectTasteProfile } from "../data/selectors.js";

/**
 * Screen-facing controller for the P3 data contract.
 *
 * UI workers can consume this hook without knowing localStorage keys. The
 * service is injectable so the same flow can be exercised with memory storage.
 */
export function useVineaData(userId, service) {
  const storage = useMemo(() => service || getDefaultStorage(), [service]);
  const [data, setData] = useState(() => userId ? storage.readUserData(userId) : null);
  const [scanDraft, setScanDraftState] = useState(() => userId ? storage.readScanDraft(userId) : null);

  const refresh = useCallback(() => {
    const next = userId ? storage.readUserData(userId) : null;
    setData(next);
    return next;
  }, [storage, userId]);

  const savePost = useCallback((draft) => {
    if (!userId) return null;
    const result = storage.savePost(userId, draft);
    setData(result.data);
    storage.clearScanDraft(userId);
    setScanDraftState(null);
    return result;
  }, [storage, userId]);

  const addToCellar = useCallback((wineOrScanResult, overrides) => {
    if (!userId) return null;
    const result = storage.addToCellar(userId, wineOrScanResult, overrides);
    setData(result.data);
    return result;
  }, [storage, userId]);

  const saveScanDraft = useCallback((scanResultOrDraft) => {
    if (!userId) return null;
    const draft = storage.writeScanDraft(userId, scanResultOrDraft);
    setScanDraftState(draft);
    return draft;
  }, [storage, userId]);

  const clearScanDraft = useCallback(() => {
    if (!userId) return;
    storage.clearScanDraft(userId);
    setScanDraftState(null);
  }, [storage, userId]);

  const tasteProfile = useMemo(
    () => data ? selectTasteProfile(data.records, data.wines, userId) : null,
    [data, userId],
  );
  const cellarStats = useMemo(() => selectCellarStats(data?.cellarItems || []), [data]);

  return {
    data,
    wines: data?.wines || [],
    records: data?.records || [],
    cellarItems: data?.cellarItems || [],
    cellarStats,
    tasteProfile,
    scanDraft,
    refresh,
    savePost,
    addToCellar,
    saveScanDraft,
    clearScanDraft,
  };
}

