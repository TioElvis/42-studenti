"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Upload } from "lucide-react";

import { DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { useI18n } from "@/providers/i18n-provider";
import type { ContentSection, ContributeResult } from "@/lib/types";
import { LoadingText } from "@/components/ui/loading-text";

/** Mirror of the server rules: no empty / `.` / `..` segments, no backslash,
 * no leading or trailing slash. (The server re-validates everything.) */
function validPath(p: string): boolean {
  if (!p || p.includes("\\") || p.startsWith("/") || p.endsWith("/")) return false;
  return p.split("/").every((seg) => seg !== "" && seg !== "." && seg !== ".." && !seg.startsWith("."));
}

function joinPath(...parts: string[]): string {
  return parts.filter(Boolean).join("/");
}

/** Commit a file (or an empty folder) straight to assets/<section>/ on GitHub.
 * Same folder + filename as an existing file → that file is updated. */
export function ContributeModal({
  open,
  onOpenChange,
  section,
  intent = "upload",
  initialFolder = "",
  folders,
  existingPaths,
  replaceablePaths,
  maxUploadMb,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  section: ContentSection;
  /** "upload" adds/updates a file; "folder" creates an (empty) folder. */
  intent?: "upload" | "folder";
  /** Folder preselected as the upload target ("" = section root). */
  initialFolder?: string;
  /** Existing folders of the section (for the picker). */
  folders: string[];
  /** Paths of existing files (to tell "uploading" from "updating"). */
  existingPaths: ReadonlySet<string>;
  /** Existing files this student may overwrite (the server enforces it too). */
  replaceablePaths: ReadonlySet<string>;
  /** Largest file the server accepts, in MiB (it re-checks anyway). */
  maxUploadMb?: number;
  /** Called after a successful commit so the caller can reload the listing. */
  onDone?: () => void;
}) {
  const { t } = useI18n();
  const isFolderIntent = intent === "folder";
  const [folder, setFolder] = React.useState("");
  const [newFolder, setNewFolder] = React.useState("");
  const [filename, setFilename] = React.useState("");
  const [b64, setB64] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<ContributeResult | null>(null);

  React.useEffect(() => {
    if (open) {
      setFolder(initialFolder);
      setNewFolder("");
      setFilename("");
      setB64("");
      setMessage("");
      setError(null);
      setResult(null);
    }
  }, [open, initialFolder, intent]);

  const targetFolder = joinPath(folder, newFolder.trim());
  const name = filename.trim();
  const fullPath = joinPath(targetFolder, name);
  // The filename may itself carry subfolders ("ex03/notes.md"): it's just a path.
  const willUpdate = !isFolderIntent && existingPaths.has(fullPath);
  const blocked = willUpdate && !replaceablePaths.has(fullPath);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (maxUploadMb && f.size > maxUploadMb * 1024 * 1024) {
      setB64("");
      setFilename("");
      setError(t("contribute.errSize", { max: maxUploadMb }));
      e.target.value = "";
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === "string" ? reader.result : "";
      setB64(res.split(",")[1] ?? "");
      setFilename(f.name);
    };
    reader.readAsDataURL(f);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isFolderIntent) {
      if (!newFolder.trim()) {
        setError(t("contribute.errFolder"));
        return;
      }
    } else {
      if (!name || !b64) {
        setError(t("contribute.errFile"));
        return;
      }
    }
    const path = isFolderIntent ? targetFolder : fullPath;
    if (!validPath(path)) {
      setError(t("contribute.errPath"));
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.contributeContent(
        isFolderIntent
          ? { section, path, create_folder: true, message: message.trim() || null }
          : {
              section,
              path,
              content: b64,
              encoding: "base64",
              message: message.trim() || null,
            },
      );
      setResult(res);
      onDone?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("contribute.errGeneric"));
    } finally {
      setSubmitting(false);
    }
  }

  const label = "mb-1 block font-mono text-xs text-[var(--text-muted)]";
  const note = "mt-1 font-mono text-[11px] text-[var(--text-muted)]";

  const submitLabel = isFolderIntent
    ? t("contribute.submitFolder")
    : willUpdate
      ? t("contribute.submitUpdate")
      : t("contribute.submit");
  const submittingLabel = isFolderIntent
    ? t("contribute.submittingFolder")
    : willUpdate
      ? t("contribute.submittingUpdate")
      : t("contribute.submitting");
  const successBody = isFolderIntent
    ? t("contribute.successFolder")
    : result?.action === "updated"
      ? t("contribute.successUpdated")
      : t("contribute.successCreated");

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={isFolderIntent ? t("contribute.titleFolder") : t("contribute.title")}
        barTitle={t("contribute.bar")}
      >
        {result ? (
          <div className="flex flex-col gap-3" role="status">
            <p className="font-display text-lg">{t("contribute.successTitle")}</p>
            <p className="font-mono text-sm text-[var(--text-muted)]">{successBody}</p>
            {isFolderIntent ? (
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                {t("contribute.close")}
              </Button>
            ) : (
              <Button variant="outline" onClick={() => setResult(null)}>
                {t("contribute.another")}
              </Button>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className={label} htmlFor="contribute-folder">
                {t("contribute.folderLabel")}
              </label>
              <select
                id="contribute-folder"
                name="folder"
                value={folder}
                onChange={(e) => setFolder(e.target.value)}
                className="w-full border border-[var(--border)] bg-[var(--surface)] px-2 py-2 font-mono text-sm rounded-[var(--radius-input)]"
              >
                <option value="">{t("contribute.folderRoot")}</option>
                {[...new Set([...folders, ...(initialFolder ? [initialFolder] : [])])]
                  .sort((a, b) => a.localeCompare(b))
                  .map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className={label} htmlFor="contribute-newfolder">
                {isFolderIntent
                  ? t("contribute.newFolderRequiredLabel")
                  : t("contribute.newFolderLabel")}
              </label>
              <Input
                id="contribute-newfolder"
                name="newFolder"
                autoComplete="off"
                value={newFolder}
                onChange={(e) => setNewFolder(e.target.value)}
                placeholder={t("contribute.newFolderPlaceholder")}
                maxLength={200}
              />
              <p className={note}>
                {isFolderIntent ? t("contribute.folderHelpEmpty") : t("contribute.folderHelp")}
              </p>
            </div>

            {!isFolderIntent && (
              <div>
                <label className={label}>{t("contribute.fileLabel")}</label>
                <label className="flex cursor-pointer items-center gap-2 border border-dashed border-[var(--border)] bg-[var(--surface)] px-3 py-3 font-mono text-xs hover:bg-[var(--surface-2)] rounded-[var(--radius-input)]">
                  <Upload className="h-4 w-4" />
                  <span className="truncate">{filename || t("contribute.fileLabel")}</span>
                  <input type="file" name="file" onChange={onFile} className="sr-only" />
                </label>
                {maxUploadMb && (
                  <p className={note}>{t("contribute.maxSize", { max: maxUploadMb })}</p>
                )}
              </div>
            )}

            {willUpdate && (
              <p className="border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1.5 font-mono text-xs rounded-[var(--radius-inner)]">
                {t(blocked ? "contribute.notYours" : "contribute.willOverwrite")} <span className="break-all">{fullPath}</span>
              </p>
            )}

            <div>
              <label className={label} htmlFor="contribute-message">{t("contribute.messageLabel")}</label>
              <Input
                id="contribute-message"
                name="message"
                autoComplete="off"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={200}
              />
            </div>

            {error && (
              <p className="font-mono text-xs text-[var(--primary)]" role="alert">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={submitting || blocked}>
                {submitting ? <LoadingText>{submittingLabel}</LoadingText> : submitLabel}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </DialogPrimitive.Root>
  );
}
