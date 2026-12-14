"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Info,
  Link2,
  Loader2,
  RefreshCw,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { GoogleConnect } from "@/components/auth/google-connect";
import { useAuthStatus } from "@/components/auth/auth-provider";
import { Label } from "@/components/ui/label";
import type { UserSpreadsheet } from "@/lib/google-sheets";

type GoogleSheetPickerProps = {
  onImportCsv: (csv: string, label: string) => void;
  serviceAccountEmail?: string | null;
};

export function GoogleSheetPicker({
  onImportCsv,
  serviceAccountEmail,
}: GoogleSheetPickerProps) {
  const { status } = useAuthStatus();
  const [sheets, setSheets] = useState<UserSpreadsheet[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [importingSelected, setImportingSelected] = useState(false);

  const [showLinkInput, setShowLinkInput] = useState(false);
  const [sheetUrl, setSheetUrl] = useState("");
  const [importingUrl, setImportingUrl] = useState(false);

  const canFetchSheets =
    status.authenticated && status.googleConnected && status.googleSheetsScope;

  const fetchUserSheets = useCallback(async () => {
    if (!canFetchSheets) return;
    setLoadingList(true);
    setListError(null);
    try {
      const response = await fetch("/api/sheets/list", { cache: "no-store" });
      const data = (await response.json()) as {
        sheets?: UserSpreadsheet[];
        error?: string;
      };
      if (!response.ok || !data.sheets) {
        throw new Error(data.error ?? "Could not load your Google Sheets.");
      }
      setSheets(data.sheets);
    } catch (error) {
      setListError(
        error instanceof Error
          ? error.message
          : "Could not load your Google Sheets.",
      );
    } finally {
      setLoadingList(false);
    }
  }, [canFetchSheets]);

  useEffect(() => {
    if (!canFetchSheets) return;

    let cancelled = false;
    fetch("/api/sheets/list", { cache: "no-store" })
      .then(async (response) => {
        const data = (await response.json()) as {
          sheets?: UserSpreadsheet[];
          error?: string;
        };
        if (!response.ok || !data.sheets) {
          throw new Error(data.error ?? "Could not load your Google Sheets.");
        }
        if (!cancelled) {
          setSheets(data.sheets);
          setListError(null);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setListError(
            error instanceof Error
              ? error.message
              : "Could not load your Google Sheets.",
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [canFetchSheets]);

  const filteredSheets = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sheets;
    return sheets.filter((sheet) => sheet.name.toLowerCase().includes(q));
  }, [sheets, search]);

  const toggleSheet = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  };

  const importSelectedSheets = async () => {
    if (selectedIds.length === 0) {
      toast.error("Select at least one Google Sheet first.");
      return;
    }

    setImportingSelected(true);
    try {
      const results = await Promise.all(
        selectedIds.map(async (spreadsheetId) => {
          const response = await fetch("/api/sheet", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ spreadsheetId }),
          });
          const data = (await response.json()) as {
            csv?: string;
            error?: string;
            title?: string;
          };
          if (!response.ok || !data.csv) {
            throw new Error(data.error ?? "Could not import selected sheet.");
          }
          const sheetMeta = sheets.find((s) => s.id === spreadsheetId);
          return {
            csv: data.csv,
            name: sheetMeta?.name || data.title || "Google Sheet",
          };
        }),
      );

      if (results.length === 1) {
        onImportCsv(results[0].csv, `Google Sheet · ${results[0].name}`);
      } else {
        // Combine CSVs: keep header from first, append data rows from subsequent sheets
        const combinedLines: string[] = [];
        results.forEach((res, idx) => {
          const lines = res.csv.trim().split(/\r?\n/);
          if (idx === 0) {
            combinedLines.push(...lines);
          } else if (lines.length > 1) {
            combinedLines.push(...lines.slice(1));
          }
        });
        onImportCsv(
          combinedLines.join("\n"),
          `${results.length} Google Sheets`,
        );
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not import selected sheets.",
      );
    } finally {
      setImportingSelected(false);
    }
  };

  const importFromUrl = async () => {
    if (!sheetUrl.trim()) {
      toast.error("Paste a Google Sheet link first.");
      return;
    }

    setImportingUrl(true);
    try {
      const response = await fetch("/api/sheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: sheetUrl.trim() }),
      });
      const data = (await response.json()) as {
        csv?: string;
        error?: string;
        via?: "public" | "google" | "service-account";
        title?: string;
      };
      if (!response.ok || !data.csv) {
        throw new Error(data.error ?? "Could not import that sheet.");
      }
      onImportCsv(
        data.csv,
        data.via !== "public" && data.title
          ? `Google Sheet · ${data.title}`
          : "Google Sheet",
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not import that sheet.",
      );
    } finally {
      setImportingUrl(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Primary: service account (works for live users) or Google OAuth */}
      <GoogleConnect serviceAccountEmail={serviceAccountEmail} />

      {/* Primary when connected: Multi-select list of user's Google Sheets */}
      {canFetchSheets ? (
        <div className="rounded-2xl border border-[#ddd5c6] bg-[#faf6ed] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[0.74rem] font-extrabold text-[#1d1b16]">
                Select from your Google Sheets
              </p>
              <p className="text-[0.64rem] text-[#81796b]">
                Choose one or more spreadsheets to import recipients from.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fetchUserSheets()}
              disabled={loadingList}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#d9d0bf] bg-[#fffdf8] px-2.5 text-[0.68rem] font-bold text-[#3f3a30] hover:border-[#1d1b16] disabled:opacity-60"
            >
              <RefreshCw
                className={`size-3.5 ${loadingList ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>

          {sheets.length > 4 ? (
            <div className="relative mt-2.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#9a9284]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter your spreadsheets…"
                className="field h-9 rounded-lg !pl-8 text-[0.76rem]"
              />
            </div>
          ) : null}

          <div className="mt-2.5 max-h-52 overflow-y-auto rounded-xl border border-[#e4dccd] bg-[#fffdf8]">
            {loadingList ? (
              <div className="flex items-center justify-center gap-2 py-8 text-[0.72rem] font-semibold text-[#81796b]">
                <Loader2 className="size-4 animate-spin" />
                Loading your spreadsheets…
              </div>
            ) : listError ? (
              <div className="p-3 text-[0.7rem] leading-relaxed text-[#a64025]">
                {listError}
              </div>
            ) : filteredSheets.length === 0 ? (
              <div className="py-6 text-center text-[0.72rem] text-[#81796b]">
                {sheets.length === 0
                  ? "No Google Sheets found in your Drive."
                  : "No spreadsheets match that search."}
              </div>
            ) : (
              <ul className="divide-y divide-[#efe8da]">
                {filteredSheets.map((sheet) => {
                  const checked = selectedIds.includes(sheet.id);
                  return (
                    <li key={sheet.id}>
                      <button
                        type="button"
                        onClick={() => toggleSheet(sheet.id)}
                        className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors ${
                          checked ? "bg-[#f6f9e9]" : "hover:bg-[#faf6ed]"
                        }`}
                      >
                        <span
                          className={`grid size-4 shrink-0 place-items-center rounded border ${
                            checked
                              ? "border-[#1d1b16] bg-[#1d1b16] text-[#fffdf8]"
                              : "border-[#c9c0ae] bg-[#fffdf8]"
                          }`}
                        >
                          {checked ? <Check className="size-3" strokeWidth={3} /> : null}
                        </span>
                        <FileSpreadsheet className="size-4 shrink-0 text-[#4c5b10]" />
                        <span className="min-w-0 flex-1 truncate text-[0.76rem] font-bold text-[#2e2b24]">
                          {sheet.name}
                        </span>
                        {sheet.modifiedTime ? (
                          <span className="shrink-0 text-[0.62rem] text-[#8b8375]">
                            {new Date(sheet.modifiedTime).toLocaleDateString()}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <span className="text-[0.66rem] font-semibold text-[#81796b]">
              {selectedIds.length} selected
            </span>
            <button
              type="button"
              onClick={() => void importSelectedSheets()}
              disabled={importingSelected || selectedIds.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#1d1b16] px-4 text-[0.74rem] font-bold text-[#fffdf8] transition-colors hover:bg-[#312d25] disabled:opacity-50"
            >
              {importingSelected ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              Import selected{selectedIds.length > 0 ? ` (${selectedIds.length})` : ""}
            </button>
          </div>
        </div>
      ) : null}

      {/* Optional: Paste a Google Sheet link */}
      <div className="rounded-2xl border border-[#e8e0d1] bg-[#faf6ed]/70 px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => setShowLinkInput((prev) => !prev)}
          className="flex w-full items-center justify-between text-left text-[0.72rem] font-bold text-[#4f4a40]"
        >
          <span>Or paste a Google Sheet link (optional)</span>
          {showLinkInput ? (
            <ChevronUp className="size-4 text-[#8b8375]" />
          ) : (
            <ChevronDown className="size-4 text-[#8b8375]" />
          )}
        </button>

        {showLinkInput ? (
          <div className="mt-3">
            <Label
              htmlFor="sheet-url"
              className="text-[0.7rem] font-bold text-[#4f4a40]"
            >
              Google Sheet link
            </Label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#9a9284]" />
                <input
                  id="sheet-url"
                  type="url"
                  className="field h-11 rounded-xl !pl-10"
                  placeholder="https://docs.google.com/spreadsheets/d/…"
                  value={sheetUrl}
                  onChange={(event) => setSheetUrl(event.target.value)}
                />
              </div>
              <button
                type="button"
                onClick={() => void importFromUrl()}
                disabled={importingUrl}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1d1b16] px-4 text-[0.76rem] font-bold text-[#fffdf8] transition-colors hover:bg-[#312d25] disabled:opacity-60"
              >
                {importingUrl ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <RefreshCw className="size-4" />
                )}
                Import sheet
              </button>
            </div>
            <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#e8e0d1] bg-[#fffdf8] px-3 py-2">
              <Info className="mt-0.5 size-3.5 shrink-0 text-[#8b8375]" />
              <p className="text-[0.64rem] leading-relaxed text-[#81796b]">
                Public sheets work as-is. For a private sheet,{" "}
                {serviceAccountEmail ? (
                  <>
                    share it with{" "}
                    <span className="font-bold text-[#4f4a40]">
                      {serviceAccountEmail}
                    </span>{" "}
                    as Viewer, or connect Google above.
                  </>
                ) : (
                  <>
                    connect Google above or share it as{" "}
                    <span className="font-bold text-[#4f4a40]">
                      Anyone with the link → Viewer
                    </span>
                    .
                  </>
                )}
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
