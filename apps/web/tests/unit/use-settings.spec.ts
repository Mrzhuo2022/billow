import { beforeAll, describe, expect, it, vi } from "vitest";

type MigrateFn = (persistedState: unknown, version: number) => unknown;

let migrate: MigrateFn;
let SETTINGS_DEFAULTS: typeof import("../../hooks/use-settings").SETTINGS_DEFAULTS;

const createMockStorage = () => {
  const store = new Map<string, string>();

  return {
    getItem: (key: string) => (store.has(key) ? store.get(key) ?? null : null),
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  } satisfies Storage;
};

beforeAll(async () => {
  vi.stubGlobal("localStorage", createMockStorage());

  const settingsModule = await import("../../hooks/use-settings");

  migrate = settingsModule.useSettings.persist?.getOptions().migrate as MigrateFn;
  SETTINGS_DEFAULTS = settingsModule.SETTINGS_DEFAULTS;
});

describe("useSettings persistence migration", () => {
  const requireMigrate = () => {
    if (typeof migrate !== "function") {
      throw new Error("Expected migrate function to be available");
    }
    return migrate;
  };

  it("normalizes legacy casing and aliases", () => {
    const result = requireMigrate()(
      {
        currency: "usd",
        locale: "zh-CN",
        appearance: "Dark",
      },
      1,
    );

    expect(result).toEqual({
      currency: "USD",
      language: "zh",
      theme: "dark",
      reminderChannels: SETTINGS_DEFAULTS.reminderChannels,
    });
  });

  it("falls back to defaults when values are missing", () => {
    const result = requireMigrate()({}, 0);

    expect(result).toEqual(SETTINGS_DEFAULTS);
  });

  it("ignores unsupported values", () => {
    const result = requireMigrate()(
      {
        currency: "btc",
        language: "elvish",
        theme: "neon",
      },
      2,
    );

    expect(result).toEqual(SETTINGS_DEFAULTS);
  });
});

