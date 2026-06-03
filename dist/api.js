"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchJson = fetchJson;
async function fetchJson(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            return {
                success: false,
                error: `Request failed with ${response.status}: ${response.statusText}`,
            };
        }
        const data = (await response.json());
        return {
            success: true,
            data,
        };
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Unknown network error";
        return {
            success: false,
            error: `Network error: ${message}`,
        };
    }
}
