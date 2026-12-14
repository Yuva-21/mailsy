import { GoogleSheetError } from "@/lib/google-sheet-error";
import {
  readPrivateSheet,
  readSheetWithServiceAccount,
} from "@/lib/google-sheets";
import { getServiceAccountEmail } from "@/lib/google-service-account";

function extractSheet(url: URL) {
  const published = url.pathname.match(/\/spreadsheets\/d\/e\/([^/]+)/);
  if (published) {
    return { id: published[1], published: true, gid: "" };
  }

  const standard = url.pathname.match(/\/spreadsheets\/d\/([^/]+)/);
  if (!standard) return null;

  const gidFromQuery = url.searchParams.get("gid") ?? "";
  const gidFromHash = new URLSearchParams(url.hash.replace(/^#/, "")).get("gid") ?? "";

  return {
    id: standard[1],
    published: false,
    gid: gidFromQuery || gidFromHash,
  };
}

type PublicCsvResult =
  | { ok: true; csv: string }
  | { ok: false; reason: "http" | "private" | "empty" | "size" };

async function fetchPublicCsv(exportUrl: string): Promise<PublicCsvResult> {
  const response = await fetch(exportUrl, {
    redirect: "follow",
    headers: { "User-Agent": "Mailsy/0.1 (sheet importer)" },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });

  if (!response.ok) {
    return {
      ok: false,
      reason: response.status === 401 || response.status === 403 ? "private" : "http",
    };
  }

  const contentType = response.headers.get("content-type") ?? "";
  const csv = await response.text();

  if (
    contentType.includes("text/html") ||
    csv.trimStart().startsWith("<!DOCTYPE") ||
    csv.trimStart().startsWith("<html")
  ) {
    return { ok: false, reason: "private" };
  }

  if (csv.length > 5_000_000) {
    return { ok: false, reason: "size" };
  }

  if (!csv.trim()) {
    return { ok: false, reason: "empty" };
  }

  return { ok: true, csv };
}

function privateSheetMessage() {
  const serviceEmail = getServiceAccountEmail();

  if (serviceEmail) {
    return `This sheet is private. Share it with ${serviceEmail} as Viewer, or set sharing to “Anyone with the link → Viewer”.`;
  }

  return "This sheet is private. Sign in with Google to import it, or set sharing to “Anyone with the link → Viewer”.";
}

type PrivateSheetResult = {
  sheet: { csv: string; title: string };
  via: "google" | "service-account";
};

/**
 * Tries the signed-in user's Google token first, then the shared service
 * account. The service account path needs no OAuth consent screen, no domain
 * ownership, and no Google verification.
 */
async function readPrivateWithFallback(
  spreadsheetId: string,
  gid: string,
): Promise<PrivateSheetResult | null> {
  let oauthError: GoogleSheetError | null = null;

  try {
    const sheet = await readPrivateSheet(spreadsheetId, gid);
    if (sheet) return { sheet, via: "google" };
  } catch (error) {
    if (error instanceof GoogleSheetError) {
      oauthError = error;
    } else {
      throw error;
    }
  }

  const sheet = await readSheetWithServiceAccount(spreadsheetId, gid);
  if (sheet) return { sheet, via: "service-account" };

  if (oauthError) throw oauthError;
  return null;
}

function errorResponse(error: unknown) {
  if (error instanceof GoogleSheetError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  return Response.json(
    { error: "Could not read that Google Sheet." },
    { status: 502 },
  );
}

export async function POST(request: Request) {
  let input: { url?: string; spreadsheetId?: string; gid?: string };

  try {
    input = (await request.json()) as {
      url?: string;
      spreadsheetId?: string;
      gid?: string;
    };
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Saved-sheet path: the client already has the spreadsheet and tab IDs.
  if (input.spreadsheetId?.trim()) {
    const spreadsheetId = input.spreadsheetId.trim();
    const gid = input.gid?.trim() ?? "";

    try {
      const result = await readPrivateWithFallback(spreadsheetId, gid);

      if (!result) {
        return Response.json(
          { error: privateSheetMessage() },
          { status: 401 },
        );
      }

      return Response.json(
        {
          csv: result.sheet.csv,
          sheetId: spreadsheetId,
          gid,
          published: false,
          via: result.via,
          title: result.sheet.title,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch (error) {
      return errorResponse(error);
    }
  }

  if (!input.url) {
    return Response.json({ error: "Paste a Google Sheet link." }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(input.url);
  } catch {
    return Response.json({ error: "That does not look like a URL." }, { status: 400 });
  }

  if (parsed.hostname !== "docs.google.com") {
    return Response.json(
      { error: "Only docs.google.com spreadsheet links are supported." },
      { status: 400 },
    );
  }

  const sheet = extractSheet(parsed);
  if (!sheet) {
    return Response.json(
      { error: "That link does not look like a Google Sheet." },
      { status: 400 },
    );
  }

  const exportUrl = sheet.published
    ? `https://docs.google.com/spreadsheets/d/e/${sheet.id}/pub?output=csv`
    : `https://docs.google.com/spreadsheets/d/${sheet.id}/export?format=csv${
        sheet.gid ? `&gid=${encodeURIComponent(sheet.gid)}` : ""
      }`;

  try {
    const publicResult = await fetchPublicCsv(exportUrl);

    if (publicResult.ok) {
      return Response.json(
        {
          csv: publicResult.csv,
          sheetId: sheet.id,
          gid: sheet.gid,
          published: sheet.published,
          via: "public",
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    if (publicResult.reason === "size") {
      return Response.json(
        { error: "That sheet is too large to import (5 MB limit)." },
        { status: 413 },
      );
    }

    if (publicResult.reason === "empty") {
      return Response.json(
        {
          error:
            "No readable data was returned. Make sure the link points at a tab with rows, not just the file preview.",
        },
        { status: 400 },
      );
    }

    if (!sheet.published) {
      try {
        const result = await readPrivateWithFallback(sheet.id, sheet.gid);

        if (result) {
          return Response.json(
            {
              csv: result.sheet.csv,
              sheetId: sheet.id,
              gid: sheet.gid,
              published: false,
              via: result.via,
              title: result.sheet.title,
            },
            { headers: { "Cache-Control": "no-store" } },
          );
        }
      } catch (error) {
        return errorResponse(error);
      }

      return Response.json(
        { error: privateSheetMessage() },
        { status: 400 },
      );
    }

    return Response.json(
      {
        error:
          "Google Sheets refused the export. Make sure the sheet is public (Anyone with the link → Viewer).",
      },
      { status: 400 },
    );
  } catch (error) {
    if (error instanceof GoogleSheetError) {
      return errorResponse(error);
    }

    const message =
      error instanceof Error && error.name === "TimeoutError"
        ? "Google Sheets took too long to respond."
        : "Could not fetch that Google Sheet. Check the link and sharing settings.";

    return Response.json({ error: message }, { status: 502 });
  }
}
