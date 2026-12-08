"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Download, FileText, MessageSquare } from "lucide-react";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { Textarea } from "@/core/ui/primitives/textarea";
import type { PortalProjectDetailDto } from "./portal-types";

interface PortalProjectCollabProps {
  projectId: string;
  comments: PortalProjectDetailDto["comments"];
  fileAssets: PortalProjectDetailDto["fileAssets"];
  onError: (msg: string | null) => void;
}

export function PortalProjectCollab({
  projectId,
  comments,
  fileAssets,
  onError,
}: PortalProjectCollabProps) {
  const router = useRouter();
  const [commentBody, setCommentBody] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleComment(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    onError(null);
    try {
      const res = await fetch(`/api/portal/projects/${projectId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: commentBody }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        onError(json.error?.message ?? "Erro ao enviar comentario.");
        return;
      }
      setCommentBody("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function downloadFile(assetId: string) {
    onError(null);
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
      onError(json.error?.message ?? "Nao foi possivel baixar o arquivo.");
      return;
    }
    window.open(json.downloadUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            Mensagens & Alinhamentos ({comments.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleComment} className="space-y-2">
            <Textarea
              rows={2}
              placeholder="Envie uma duvida ou comentario sobre a entrega..."
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              required
            />
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={busy}>
                Enviar mensagem
              </Button>
            </div>
          </form>
          <div className="space-y-2.5">
            {comments.map((comment) => (
              <div
                key={comment.id}
                className="rounded-[var(--radius-brand)] border border-border bg-surface-muted/40 p-3 text-xs"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">{comment.author.name}</span>
                  <span className="text-[11px] text-ink-muted">
                    {new Date(comment.createdAt).toLocaleDateString("pt-BR")}
                  </span>
                </div>
                <p className="whitespace-pre-line text-ink">{comment.body}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Arquivos & Entregaveis ({fileAssets.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border p-0">
          {fileAssets.length === 0 ? (
            <p className="p-5 text-xs text-ink-muted">
              Nenhum entregavel compartilhado neste projeto ainda.
            </p>
          ) : (
            fileAssets.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{file.fileName}</p>
                  <p className="text-[11px] text-ink-muted">
                    {(Number(file.sizeBytes) / 1024).toFixed(1)} KB · {file.uploadedBy.name}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => downloadFile(file.id)}
                >
                  <Download className="h-3.5 w-3.5" />
                  Baixar
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
