import { Err } from "../models/error";

/**
 * Reads the error body of a failed response.
 *
 * The API answers errors with JSON, but a proxy or gateway in front of it can
 * answer with an HTML or plain-text page (for example on a 502 or 504). Parsing
 * that as JSON throws, so fall back to an `Err` built from the raw text.
 *
 * @param {Response} res - The failed response.
 * @returns {Promise<Err>} The error details.
 */
export const toErr = async (res: Response): Promise<Err> => {
  const text = await res.text();

  try {
    return JSON.parse(text) as Err;
  } catch {
    return {
      code: res.status,
      details: [],
      error: text || res.statusText,
    };
  }
};

export default toErr;
