// The fixture has no Node types; the no-process-env violation needs the global to exist.
declare var process: { env: Record<string, string | undefined> };
