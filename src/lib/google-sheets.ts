import Papa from "papaparse";
import {
  getGoogleAccessToken,
  GoogleTokenExpiredError,
} from "@/lib/auth";
import { GoogleSheetError } from "@/lib/google-sheet-error";
import {
  getServiceAccountEmail,
  getServiceAccountToken,
  isServiceAccountConfigured,
} from "@/lib/google-service-account";

const SHEETS_API = "https://sheets.googleapis.com/v4/spreadsheets";
const DRIVE_FILES_API = "https://www.googleapis.com/drive/v3/files";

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

async function parseGoogleForbiddenError(
  response: Response,
  apiName: "Google Sheets API" | "Google Drive API",
  permissionLabel: string,
  fallback: string,
): Promise<GoogleSheetError> {
  let googleReason = "";
  let googleMessage = "";
  try {
    const errBody = (await response.json()) as {
      error?: {
        message?: string;
        errors?: Array<{ reason?: string; message?: string }>;
      };
    };
    googleReason = errBody.error?.errors?.[0]?.reason ?? "";
    googleMessage = errBody.error?.message ?? "";
  } catch {
    // Ignore JSON parse failure on error body.
  }

  if (
    googleReason === "accessNotConfigured" ||
    googleMessage.toLowerCase().includes("has not been used in project") ||
    googleMessage.toLowerCase().includes("it is disabled")
  ) {
    return new GoogleSheetError(
      `${apiName} is disabled in your Google Cloud project. Enable '${apiName}' in Google Cloud Console → APIs & Services → Library, then try again.`,
      403,
    );
  }

  if (
    googleReason === "insufficientPermissions" ||
    googleMessage.toLowerCase().includes("insufficient")
  ) {
    return new GoogleSheetError(
      `${permissionLabel} was not granted. Sign out and sign back in with Google, making sure all checkboxes are ticked.`,
      403,
    );
  }

  return new GoogleSheetError(googleMessage || fallback, 403);
}

async function sheetsGet<T>(
  path: string,
  accessToken: string,
  deniedMessage: string,
): Promise<T> {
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
      "Google rejected the saved credentials. Reconnect Google or check the service account key.",
      401,
    );
  }

  if (response.status === 403) {
    throw await parseGoogleForbiddenError(
      response,
      "Google Sheets API",
      "Google Sheets read-only permission",
      deniedMessage,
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

async function readSheetWithToken(
  spreadsheetId: string,
  gid: string,
  accessToken: string,
  deniedMessage: string,
): Promise<{ csv: string; title: string }> {
  const metadata = await sheetsGet<SpreadsheetMetadata>(
    `${spreadsheetId}?fields=sheets.properties(sheetId,title)`,
    accessToken,
    deniedMessage,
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
    deniedMessage,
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
 * Reads a spreadsheet with the signed-in user's Google OAuth token.
 * Returns `null` when nobody is signed in or Google is not linked.
 */
export async function readPrivateSheet(
  spreadsheetId: string,
  gid: string,
): Promise<{ csv: string; title: string } | null> {
  let accessToken: string | null;

  try {
    accessToken = await getGoogleAccessToken();
  } catch (error) {
    if (error instanceof GoogleTokenExpiredError) {
      throw new GoogleSheetError(error.message, 401);
    }
    throw error;
  }

  if (!accessToken) return null;

  return readSheetWithToken(
    spreadsheetId,
    gid,
    accessToken,
    "Google denied access to this sheet. Make sure the signed-in account can open it.",
  );
}

/**
 * Reads a spreadsheet with the Mailsy service account. No OAuth consent screen
 * or domain verification is involved; the sheet owner only has to share the
 * file with the service account email as a Viewer.
 */
export async function readSheetWithServiceAccount(
  spreadsheetId: string,
  gid: string,
): Promise<{ csv: string; title: string } | null> {
  if (!isServiceAccountConfigured()) return null;

  const accessToken = await getServiceAccountToken();
  const email = getServiceAccountEmail();

  return readSheetWithToken(
    spreadsheetId,
    gid,
    accessToken,
    `Google denied access to this sheet. Share it with ${email} as Viewer, or make it public.`,
  );
}

export type UserSpreadsheet = {
  id: string;
  name: string;
  modifiedTime?: string;
};

type DriveFileList = {
  files?: Array<{
    id?: string;
    name?: string;
    modifiedTime?: string;
  }>;
};

/**
 * Lists the signed-in user's Google Sheets through the Drive metadata scope.
 * Returns `null` when no Google account is connected.
 */
export async function listUserSpreadsheets(): Promise<
  UserSpreadsheet[] | null
> {
  let accessToken: string | null;

  try {
    accessToken = await getGoogleAccessToken();
  } catch (error) {
    if (error instanceof GoogleTokenExpiredError) {
      throw new GoogleSheetError(error.message, 401);
    }
    throw error;
  }

  if (!accessToken) return null;

  const params = new URLSearchParams({
    q: "mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false",
    fields: "files(id,name,modifiedTime)",
    orderBy: "modifiedTime desc",
    pageSize: "100",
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
      "Google access expired. Reconnect your Google account and try again.",
      401,
    );
  }

  if (response.status === 403) {
    throw await parseGoogleForbiddenError(
      response,
      "Google Drive API",
      "Google Drive read-only permission",
      "Google Drive access was denied. Reconnect Google and grant Drive access.",
    );
  }

  if (!response.ok) {
    throw new GoogleSheetError(
      "Could not list your Google Sheets. Try again in a moment.",
      502,
    );
  }

  const data = (await response.json()) as DriveFileList;

  return (data.files ?? [])
    .filter(
      (file): file is { id: string; name: string; modifiedTime?: string } =>
        Boolean(file.id && file.name),
    )
    .map((file) => ({
      id: file.id,
      name: file.name,
      modifiedTime: file.modifiedTime,
    }));
}
