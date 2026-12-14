'use client';

/**
 * useAssembly Hook
 *
 * Manages assembly configuration state, localStorage persistence,
 * validation, and memoized geometry generation.
 */

import { useState, useCallback, useMemo, useEffect } from 'react';
import type { AssemblyConfig, Assembly } from '@/lib/types';
import { DEFAULT_ASSEMBLY_CONFIG, mergeAssemblyConfig } from '@/lib/types';
import { buildAssembly, validateConfig, type ValidationResult } from '@/lib/geometry';

const STORAGE_KEY = 'cabineato_config_v02';

export interface UseAssemblyReturn {
  /** Current configuration */
  config: AssemblyConfig;
  /** Generated assembly (null if invalid config) */
  assembly: Assembly | null;
  /** Validation result */
  validation: ValidationResult;
  /** Replace full configuration */
  setConfig: (config: AssemblyConfig) => void;
  /** Deep-merge partial configuration updates */
  updateConfig: (updates: Partial<AssemblyConfig>) => void;
  /** Reset to default configuration */
  resetConfig: () => void;
  /** Is the current config valid? */
  isValid: boolean;
  /** Error messages */
  errors: string[];
  /** Warning messages */
  warnings: string[];
}

/**
 * Hook for managing assembly state with safe client-side persistence.
 */
export function useAssembly(
  initialConfig: AssemblyConfig = DEFAULT_ASSEMBLY_CONFIG
): UseAssemblyReturn {
  const [config, setConfigState] = useState<AssemblyConfig>(initialConfig);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate saved config from localStorage after mount (avoids SSR mismatch)
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<AssemblyConfig>;
        if (parsed && typeof parsed === 'object' && parsed.globalBounds) {
          setConfigState(mergeAssemblyConfig(DEFAULT_ASSEMBLY_CONFIG, parsed));
        }
      }
    } catch {
      // Ignore corrupt localStorage entries
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist config changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config, hydrated]);

  const { assembly, validation } = useMemo(() => {
    const result = validateConfig(config);

    let built: Assembly | null = null;
    if (result.valid) {
      try {
        built = buildAssembly(config);
      } catch (error) {
        console.error('Failed to build assembly:', error);
        result.valid = false;
        result.errors.push(
          error instanceof Error ? error.message : 'Unknown error building assembly'
        );
      }
    }

    return { assembly: built, validation: result };
  }, [config]);

  const setConfig = useCallback((newConfig: AssemblyConfig) => {
    setConfigState(newConfig);
  }, []);

  const updateConfig = useCallback((updates: Partial<AssemblyConfig>) => {
    setConfigState((prev) => mergeAssemblyConfig(prev, updates));
  }, []);

  const resetConfig = useCallback(() => {
    setConfigState(DEFAULT_ASSEMBLY_CONFIG);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return {
    config,
    assembly,
    validation,
    setConfig,
    updateConfig,
    resetConfig,
    isValid: validation.valid,
    errors: validation.errors,
    warnings: validation.warnings,
  };
}

export default useAssembly;
