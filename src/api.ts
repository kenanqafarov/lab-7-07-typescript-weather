import type { ApiResult } from "./types";

export async function fetchJson<T>(url: string): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url);

    if (!response.ok) {
      return {
        success: false,
        error: `Request failed with ${response.status}: ${response.statusText}`,
      };
    }

    const data = (await response.json()) as T;

    return {
      success: true,
      data,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown network error";

    return {
      success: false,
      error: `Network error: ${message}`,
    };
  }
}
