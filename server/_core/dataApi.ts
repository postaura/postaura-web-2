// External Data API stub — Manus Forge WebDevService/CallApi no longer available.
// This function is unused in production routes. If needed, replace with a direct
// API integration (e.g. YouTube Data API v3 with a Google API key).

export type DataApiCallOptions = {
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
  pathParams?: Record<string, unknown>;
  formData?: Record<string, unknown>;
};

export async function callDataApi(
  _apiId: string,
  _options: DataApiCallOptions = {}
): Promise<unknown> {
  throw new Error(
    "callDataApi is not available: Manus Forge DataAPI has been removed. " +
    "Integrate directly with the target API (e.g. YouTube Data API v3)."
  );
}
