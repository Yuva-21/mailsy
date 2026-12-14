import { GoogleSheetError } from "@/lib/google-sheet-error";
import { listUserSpreadsheets } from "@/lib/google-sheets";

export async function GET() {
  try {
    const sheets = await listUserSpreadsheets();

    if (!sheets) {
      return Response.json(
        { error: "Sign in with Google to view your spreadsheets." },
        { status: 401 },
      );
    }

    return Response.json(
      { sheets },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof GoogleSheetError) {
      return Response.json({ error: error.message }, { status: error.status });
    }

    return Response.json(
      { error: "Could not load your Google Sheets." },
      { status: 502 },
    );
  }
}
