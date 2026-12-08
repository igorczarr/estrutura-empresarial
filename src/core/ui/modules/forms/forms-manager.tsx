"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, ExternalLink, FilePlus2, ListChecks, Pencil } from "lucide-react";
import type { FormFieldDefinition } from "@/core/modules/forms/form-schema";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { EmptyState } from "@/core/ui/primitives/empty-state";
import { FormBuilderModal, type EditableForm } from "./form-builder-modal";

export interface SerializedFormItem {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  defaultOrigin: string;
  isActive: boolean;
  fields: FormFieldDefinition[];
  submissionsCount: number;
}

export interface SerializedSubmissionItem {
  id: string;
  createdAt: string;
  originSource: string | null;
  formTitle: string;
  leadId: string | null;
  leadName: string | null;
  leadEmail: string | null;
  payloadJson: Record<string, unknown>;
}

interface FormsManagerProps {
  initialForms: SerializedFormItem[];
  initialSubmissions: SerializedSubmissionItem[];
  quotaLimit: number;
  canWrite: boolean;
}

export function FormsManager({
  initialForms,
  initialSubmissions,
  quotaLimit,
  canWrite,
}: FormsManagerProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<EditableForm | "new" | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const quotaReached = initialForms.length >= quotaLimit;

  async function toggleActive(form: SerializedFormItem) {
    setBusyId(form.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/forms/${form.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !form.isActive }),
      });
      if (res.ok) {
        router.refresh();
      } else {
        setFeedback("Nao foi possivel atualizar o status do formulario.");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function copyPublicLink(slug: string) {
    const url = `${window.location.origin}/f/${slug}`;
    await navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-border pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            Captacao Estruturada · /f/[slug]
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
            Formularios Dinamicos
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={quotaReached ? "warning" : "neutral"} className="font-mono">
            Uso {initialForms.length}/{quotaLimit}
          </Badge>
          {canWrite ? (
            <Button
              type="button"
              disabled={quotaReached}
              onClick={() => setEditing("new")}
            >
              <FilePlus2 className="h-4 w-4" />
              Novo formulario
            </Button>
          ) : null}
        </div>
      </div>

      {feedback ? (
        <p className="rounded-[var(--radius-brand)] border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
          {feedback}
        </p>
      ) : null}

      {editing ? (
        <FormBuilderModal
          initial={editing === "new" ? undefined : editing}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            router.refresh();
          }}
        />
      ) : null}

      {initialForms.length === 0 ? (
        <EmptyState
          title="Nenhum formulario cadastrado"
          description="Crie um formulario dinamico para captar leads direto no funil do CRM."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {initialForms.map((form) => (
            <Card key={form.id}>
              <CardHeader>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <CardTitle>{form.title}</CardTitle>
                    <Badge tone={form.isActive ? "positive" : "neutral"}>
                      {form.isActive ? "Ativo" : "Inativo"}
                    </Badge>
                  </div>
                  <p className="font-mono text-xs text-ink-muted">/f/{form.slug}</p>
                </div>
                <Badge tone="accent" className="font-mono">
                  {form.submissionsCount} envios
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                {form.description ? (
                  <p className="text-xs text-ink-muted">{form.description}</p>
                ) : null}
                <div className="flex flex-wrap gap-1.5">
                  {form.fields.map((field) => (
                    <Badge key={field.key} tone="neutral">
                      {field.label}
                      {field.required ? "*" : ""}
                    </Badge>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => copyPublicLink(form.slug)}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedSlug === form.slug ? "Link copiado!" : "Copiar link"}
                  </Button>
                  <Button type="button" size="sm" variant="ghost" asChild>
                    <a href={`/f/${form.slug}`} target="_blank" rel="noreferrer">
                      <ExternalLink className="h-3.5 w-3.5" />
                      Abrir
                    </a>
                  </Button>
                  {canWrite ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditing(form)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={busyId === form.id}
                        onClick={() => toggleActive(form)}
                      >
                        {form.isActive ? "Desativar" : "Ativar"}
                      </Button>
                    </>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ListChecks className="h-4 w-4 text-ink-muted" />
            Submissoes recentes ({initialSubmissions.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {initialSubmissions.length === 0 ? (
            <p className="text-xs text-ink-muted">
              Nenhuma submissao recebida ate o momento.
            </p>
          ) : (
            <div className="divide-y divide-border text-sm">
              {initialSubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="flex flex-col justify-between gap-2 py-2.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-medium text-ink">
                      {sub.leadName ?? "Lead sem nome"}{" "}
                      {sub.leadEmail ? (
                        <span className="text-xs text-ink-muted">
                          ({sub.leadEmail})
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {sub.formTitle} · Origem: {sub.originSource ?? "Direto"}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-ink-muted">
                    {new Date(sub.createdAt).toLocaleDateString("pt-BR")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
