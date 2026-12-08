"use client";

import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import type {
  FormFieldDefinition,
  FormFieldType,
} from "@/core/modules/forms/form-schema";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import { Select } from "@/core/ui/primitives/select";
import { Textarea } from "@/core/ui/primitives/textarea";

const FIELD_TYPE_OPTIONS: { value: FormFieldType; label: string }[] = [
  { value: "text", label: "Texto curto" },
  { value: "email", label: "E-mail" },
  { value: "tel", label: "Telefone / WhatsApp" },
  { value: "textarea", label: "Texto longo" },
  { value: "select", label: "Lista de opcoes" },
  { value: "number", label: "Numero" },
  { value: "url", label: "Link / URL" },
];

export interface EditableForm {
  id?: string;
  slug: string;
  title: string;
  description: string | null;
  defaultOrigin: string;
  isActive: boolean;
  fields: FormFieldDefinition[];
}

interface FormBuilderModalProps {
  initial?: EditableForm;
  onCancel: () => void;
  onSaved: () => Promise<void> | void;
}

const DEFAULT_FIELDS: FormFieldDefinition[] = [
  { key: "name", label: "Nome completo", type: "text", required: true },
  { key: "email", label: "E-mail", type: "email", required: true },
  { key: "phone", label: "WhatsApp", type: "tel", required: false },
];

export function FormBuilderModal({
  initial,
  onCancel,
  onSaved,
}: FormBuilderModalProps) {
  const isEditing = Boolean(initial?.id);
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [defaultOrigin, setDefaultOrigin] = useState(
    initial?.defaultOrigin ?? "Formulario",
  );
  const [fields, setFields] = useState<FormFieldDefinition[]>(
    initial?.fields && initial.fields.length > 0
      ? initial.fields
      : DEFAULT_FIELDS,
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function addField() {
    const idx = fields.length + 1;
    setFields((prev) => [
      ...prev,
      {
        key: `campo_${idx}`,
        label: `Novo campo ${idx}`,
        type: "text",
        required: false,
      },
    ]);
  }

  function updateField(index: number, patch: Partial<FormFieldDefinition>) {
    setFields((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    );
  }

  function removeField(index: number) {
    if (fields.length <= 1) return;
    setFields((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const url = isEditing ? `/api/forms/${initial?.id}` : "/api/forms";
      const method = isEditing ? "PATCH" : "POST";
      const payload = isEditing
        ? {
            title,
            description: description || null,
            defaultOrigin,
            fields,
          }
        : {
            slug,
            title,
            description: description || undefined,
            defaultOrigin,
            isActive: true,
            fields,
          };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Erro ao salvar formulario.");
        return;
      }
      await onSaved();
    } catch {
      setError("Falha de comunicacao ao salvar formulario.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-accent/30">
      <CardHeader>
        <CardTitle>
          {isEditing ? `Editar formulario: ${initial?.title}` : "Novo formulario dinamico"}
        </CardTitle>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Fechar
        </Button>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">
                Titulo
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="Diagnostico Comercial"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">
                Slug (/f/[slug])
              </label>
              <Input
                value={slug}
                disabled={isEditing}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
                required
                placeholder="diagnostico-rapido"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">
                Origem padrao do Lead
              </label>
              <Input
                value={defaultOrigin}
                onChange={(e) => setDefaultOrigin(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">
              Descricao publica
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[60px]"
              placeholder="Texto exibido no topo da pagina publica..."
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Campos ({fields.length})
              </p>
              <Button type="button" variant="secondary" size="sm" onClick={addField}>
                <Plus className="h-3.5 w-3.5" />
                Adicionar campo
              </Button>
            </div>

            <div className="space-y-2">
              {fields.map((field, index) => (
                <div
                  key={`${index}_${field.key}`}
                  className="grid gap-2 rounded-[var(--radius-brand)] border border-border bg-surface-muted/40 p-3 sm:grid-cols-12"
                >
                  <Input
                    className="sm:col-span-3"
                    value={field.key}
                    onChange={(e) => updateField(index, { key: e.target.value })}
                    placeholder="chave (ex: name)"
                    required
                  />
                  <Input
                    className="sm:col-span-4"
                    value={field.label}
                    onChange={(e) => updateField(index, { label: e.target.value })}
                    placeholder="Rotulo visivel"
                    required
                  />
                  <Select
                    className="sm:col-span-3"
                    value={field.type}
                    onChange={(e) =>
                      updateField(index, {
                        type: e.target.value as FormFieldType,
                      })
                    }
                  >
                    {FIELD_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </Select>
                  <div className="flex items-center justify-between gap-2 sm:col-span-2">
                    <label className="flex items-center gap-1.5 text-xs text-ink">
                      <input
                        type="checkbox"
                        checked={field.required}
                        onChange={(e) =>
                          updateField(index, { required: e.target.checked })
                        }
                      />
                      Obrig.
                    </label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={fields.length <= 1}
                      onClick={() => removeField(index)}
                      aria-label="Remover campo"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-danger" />
                    </Button>
                  </div>
                  {field.type === "select" ? (
                    <Input
                      className="sm:col-span-12"
                      value={(field.options ?? []).join(", ")}
                      onChange={(e) =>
                        updateField(index, {
                          options: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="Opcoes separadas por virgula (ex: Trafego, Branding, Site)"
                    />
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          {error ? <p className="text-xs text-danger">{error}</p> : null}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onCancel}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Salvando..." : "Salvar formulario"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
