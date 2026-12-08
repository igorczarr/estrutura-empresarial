"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { Download, Paperclip, Trash2 } from "lucide-react";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import type { ProjectFileAssetDto } from "./operations-types";

interface ProjectFilesCardProps {
  projectId: string;
  files: ProjectFileAssetDto[];
  canUpload: boolean;
}

function formatBytes(raw: string): string {
  const bytes = Number(raw);
  if (!Number.isFinite(bytes) || bytes < 1024) return `${raw} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ProjectFilesCard({
  projectId,
  files,
  canUpload,
}: ProjectFilesCardProps) {
  const router = useRouter();
  const [clientVisible, setClientVisible] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploading(true);
    setError(null);
    try {
      const contentType = file.type || "application/octet-stream";
      const presignRes = await fetch("/api/files/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "upload",
          entityType: "project",
          entityId: projectId,
          fileName: file.name,
          contentType,
          sizeBytes: Math.max(1, file.size),
        }),
      });
      const presignJson = (await presignRes.json()) as {
        uploadUrl?: string;
        storageKey?: string;
        error?: { message?: string };
      };
      if (!presignRes.ok || !presignJson.uploadUrl || !presignJson.storageKey) {
        setError(presignJson.error?.message ?? "Falha ao gerar URL de upload R2.");
        return;
      }

      const uploadRes = await fetch(presignJson.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body: file,
      });
      if (!uploadRes.ok) {
        setError("Falha ao enviar arquivo para o armazenamento R2.");
        return;
      }

      const registerRes = await fetch("/api/files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storageKey: presignJson.storageKey,
          fileName: file.name,
          mimeType: contentType,
          sizeBytes: Math.max(1, file.size),
          entityType: "project",
          entityId: projectId,
          isClientVisible: clientVisible,
        }),
      });
      const registerJson = (await registerRes.json()) as {
        error?: { message?: string };
      };
      if (!registerRes.ok) {
        setError(registerJson.error?.message ?? "Erro ao registrar anexo.");
        return;
      }
      router.refresh();
    } catch {
      setError("Erro de rede ao enviar arquivo (verifique CORS/R2).");
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload(assetId: string) {
    setBusyId(assetId);
    setError(null);
    try {
      const res = await fetch("/api/files/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "download", assetId }),
      });
      const json = (await res.json()) as {
        downloadUrl?: string;
        error?: { message?: string };
      };
      if (!res.ok || !json.downloadUrl) {
        setError(json.error?.message ?? "Erro ao gerar link de download.");
        return;
      }
      window.open(json.downloadUrl, "_blank", "noopener,noreferrer");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(assetId: string) {
    setBusyId(assetId);
    setError(null);
    try {
      const res = await fetch(`/api/files/${assetId}`, { method: "DELETE" });
      if (!res.ok) {
        setError("Erro ao remover registro do anexo.");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="flex items-center gap-2">
          <Paperclip className="h-4 w-4" />
          Anexos do Projeto (R2)
        </CardTitle>
        {canUpload ? (
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs text-ink-muted">
              <input
                type="checkbox"
                checked={clientVisible}
                onChange={(e) => setClientVisible(e.target.checked)}
              />
              Visivel ao cliente
            </label>
            <label className="inline-flex cursor-pointer items-center rounded-[var(--radius-brand)] border border-border bg-surface-muted px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface">
              {uploading ? "Enviando..." : "Anexar arquivo"}
              <input
                type="file"
                className="hidden"
                disabled={uploading}
                onChange={handleFileSelect}
              />
            </label>
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-2">
        {error ? (
          <p className="rounded-[var(--radius-brand)] border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
            {error}
          </p>
        ) : null}
        {files.length === 0 ? (
          <p className="text-xs text-ink-muted">Nenhum arquivo anexado.</p>
        ) : (
          <div className="divide-y divide-border">
            {files.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between gap-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium text-ink">
                      {file.fileName}
                    </span>
                    {file.isClientVisible ? (
                      <Badge tone="accent">Portal</Badge>
                    ) : null}
                  </div>
                  <p className="text-[11px] text-ink-muted">
                    {formatBytes(file.sizeBytes)} · {file.uploadedBy.name}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busyId === file.id}
                    onClick={() => handleDownload(file.id)}
                    aria-label="Baixar arquivo"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </Button>
                  {canUpload ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busyId === file.id}
                      onClick={() => handleDelete(file.id)}
                      aria-label="Remover arquivo"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-danger" />
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
