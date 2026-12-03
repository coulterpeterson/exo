import { useQuery } from "@tanstack/react-query";
import {
  DEFAULT_MODEL_TIER_IDS,
  MODEL_TIERS,
  type AnthropicModelOption,
  type IpcResponse,
  type ModelTier,
  type ModelTierIds,
} from "../../shared/types";

const TIER_NAMES: Record<ModelTier, string> = {
  haiku: "Haiku",
  sonnet: "Sonnet",
  opus: "Opus",
};

interface ModelTierIdsEditorProps {
  value: ModelTierIds;
  onChange: (value: ModelTierIds) => void;
  /** The saved Anthropic API URL. The model list is fetched from it, so a
   *  change has to refetch. */
  baseUrl: string | undefined;
}

/**
 * Which model ID each tier sends. Each field is free text, with a picker of
 * the models the configured endpoint lists beside it. A proxy may not
 * implement the models endpoint, and a model can be served without being
 * listed, so the list is a convenience rather than a constraint. Blank uses
 * the default.
 */
export function ModelTierIdsEditor({ value, onChange, baseUrl }: ModelTierIdsEditorProps) {
  const models = useQuery({
    queryKey: ["anthropic-models", baseUrl ?? ""],
    queryFn: async (): Promise<AnthropicModelOption[]> => {
      const result: IpcResponse<AnthropicModelOption[]> =
        await window.api.settings.listAnthropicModels();
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    retry: false,
    staleTime: 5 * 60_000,
  });

  const listed = models.data ?? [];
  const fieldClass =
    "px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";

  return (
    <div className="space-y-2">
      {MODEL_TIERS.map((tier) => {
        const current = value[tier] ?? "";
        const setTier = (id: string) => onChange({ ...value, [tier]: id });
        return (
          <div key={tier} className="flex items-center gap-2">
            <label
              htmlFor={`model-tier-id-${tier}`}
              className="w-16 text-sm font-medium text-gray-900 dark:text-gray-100"
            >
              {TIER_NAMES[tier]}
            </label>
            <input
              id={`model-tier-id-${tier}`}
              type="text"
              value={current}
              onChange={(e) => setTier(e.target.value)}
              placeholder={DEFAULT_MODEL_TIER_IDS[tier]}
              spellCheck={false}
              autoComplete="off"
              className={`flex-1 font-mono placeholder-gray-400 dark:placeholder-gray-400 ${fieldClass}`}
            />
            {/* A <select> rather than a <datalist> on the input: Chromium's
                datalist popup crashes Electron in a window that isn't shown,
                which is how the e2e suite runs. */}
            {listed.length > 0 && (
              <select
                aria-label={`Pick a listed model for ${TIER_NAMES[tier]}`}
                value={listed.some((m) => m.id === current) ? current : ""}
                onChange={(e) => {
                  if (e.target.value) setTier(e.target.value);
                }}
                className={`w-44 ${fieldClass}`}
              >
                <option value="" disabled>
                  Listed models…
                </option>
                {listed.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.displayName}
                  </option>
                ))}
              </select>
            )}
          </div>
        );
      })}
      <p className="text-xs text-gray-500 dark:text-gray-400" data-testid="anthropic-models-status">
        {models.isPending
          ? "Looking up the models your API endpoint serves…"
          : models.isError
            ? `Couldn't list models from your API endpoint (${models.error.message}). Type a model ID instead.`
            : `${listed.length} ${listed.length === 1 ? "model" : "models"} available from your API endpoint. Leave a field blank to use the default shown.`}
      </p>
    </div>
  );
}
