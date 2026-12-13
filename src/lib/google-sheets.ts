import Papa from "papaparse";
import {
  getGoogleAccessToken,
  GoogleTokenExpiredError,
} from "@/lib/auth";

const SHEETS_API = "https://sheets.googleapis.com/v4/spreadsheets";
const DRIVE_FILES_API = "https://www.googleapis.com/drive/v3/files";

export type UserSpreadsheet = {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
};

type SpreadsheetMetadata = {
  sheets?: Array<{
    properties?: {
      sheetId?: number;
      title?: string;
    };
  }>;
};

type ValueRange = {
  range?: string;
  values?: string[][];
};

export class GoogleSheetError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "GoogleSheetError";
    this.status = status;
  }
}

async function readToken(): Promise<string | null> {
  try {
    return await getGoogleAccessToken();
  } catch (error) {
    if (error instanceof GoogleTokenExpiredError) {
      throw new GoogleSheetError(error.message, 401);
    }
    throw new GoogleSheetError(
      "Google access expired. Reconnect your Google account and try again.",
      401,
    );
  }
}

async function sheetsGet<T>(path: string, accessToken: string): Promise<T> {
  const response = await fetch(`${SHEETS_API}/${path}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });

  if (response.status === 401) {
    throw new GoogleSheetError(
      "Google rejected the saved access token. Reconnect your Google account.",
      401,
    );
  }

  if (response.status === 403) {
    throw new GoogleSheetError(
      "Google denied access to this sheet. Make sure the signed-in account can open it, and grant Google Sheets access if you have not already.",
      403,
    );
  }

  if (response.status === 404) {
    throw new GoogleSheetError(
      "That spreadsheet or tab no longer exists. Check the link and try again.",
      404,
    );
  }

  if (!response.ok) {
    throw new GoogleSheetError(
      "Google Sheets could not read that file. Try again in a moment.",
      502,
    );
  }

  return (await response.json()) as T;
}

/**
 * Reads a spreadsheet with the signed-in user's Google OAuth token.
 * Returns `null` when nobody is signed in or Google is not linked, so the
 * caller can fall back to the public CSV export.
 */
export async function readPrivateSheet(
  spreadsheetId: string,
  gid: string,
): Promise<{ csv: string; title: string } | null> {
  const accessToken = await readToken();
  if (!accessToken) return null;

  const metadata = await sheetsGet<SpreadsheetMetadata>(
    `${spreadsheetId}?fields=sheets.properties(sheetId,title)`,
    accessToken,
  );

  const sheets = metadata.sheets ?? [];
  const selected = gid
    ? sheets.find((sheet) => String(sheet.properties?.sheetId ?? "") === gid)
    : sheets[0];

  const title = selected?.properties?.title;
  if (!title) {
    throw new GoogleSheetError(
      "That tab could not be found in the spreadsheet. Check the link.",
      400,
    );
  }

  const range = `'${title.replace(/'/g, "''")}'`;
  const values = await sheetsGet<ValueRange>(
    `${spreadsheetId}/values/${encodeURIComponent(range)}?majorDimension=ROWS`,
    accessToken,
  );

  const rows = values.values ?? [];
  if (rows.length === 0) {
    throw new GoogleSheetError("That tab is empty.", 400);
  }

  return {
    csv: Papa.unparse(rows),
    title,
  };
}

/**
 * Lists the signed-in user's Google Spreadsheets via Google Drive API.
 */
export async function listUserSpreadsheets(): Promise<UserSpreadsheet[] | null> {
  const accessToken = await readToken();
  if (!accessToken) return null;

  const params = new URLSearchParams({
    q: "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false",
    orderBy: "modifiedTime desc",
    pageSize: "50",
    fields: "files(id,name,modifiedTime,webViewLink)",
    supportsAllDrives: "true",
    includeItemsFromAllDrives: "true",
  });

  const response = await fetch(`${DRIVE_FILES_API}?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });

  if (response.status === 401) {
    throw new GoogleSheetError(
      "Google rejected the saved access token. Reconnect your Google account.",
      401,
    );
  }

  if (response.status === 403) {
    throw new GoogleSheetError(
      "Google Drive access is not granted or Drive API is not enabled. Reconnect Google Sheets to grant Drive metadata access.",
      403,
    );
  }

  if (!response.ok) {
    throw new GoogleSheetError(
      "Could not list your Google Sheets. Try again in a moment.",
      502,
    );
  }

  const data = (await response.json()) as {
    files?: UserSpreadsheet[];
  };

  return data.files ?? [];
}
