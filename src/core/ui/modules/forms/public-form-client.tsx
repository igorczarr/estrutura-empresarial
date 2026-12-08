"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import type { FormFieldDefinition } from "@/core/modules/forms/form-schema";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import { Select } from "@/core/ui/primitives/select";
import { Textarea } from "@/core/ui/primitives/textarea";

export interface PublicFormClientProps {
  slug: string;
  title: string;
  description: string | null;
  commercialName: string;
  fields: readonly FormFieldDefinition[];
  utm: Record<string, string>;
}

export function PublicFormClient({
  slug,
  title,
  description,
  commercialName,
  fields,
  utm,
}: PublicFormClientProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [honeypot, setHoneypot] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function setValue(key: string, val: string) {
    setValues((prev) => ({ ...prev, [key]: val }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setFieldErrors({});

    try {
      const response = await fetch(`/api/public/forms/${slug}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: values,
          originSource: utm.utm_source || undefined,
          utm,
          _website: honeypot,
        }),
      });

      const body = (await response.json()) as {
        ok?: boolean;
        error?: {
          message?: string;
          details?: { fieldErrors?: Record<string, string> };
        };
      };

      if (!response.ok) {
        if (body.error?.details?.fieldErrors) {
          setFieldErrors(body.error.details.fieldErrors);
        }
        setErrorMessage(
          body.error?.message ?? "Nao foi possivel enviar o formulario.",
        );
        return;
      }

      setSubmitted(true);
    } catch {
      setErrorMessage("Falha de comunicacao ao enviar. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardContent className="flex flex-col items-start gap-4 py-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-positive/15 text-positive">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-ink">
              Solicitacao recebida com sucesso
            </h2>
            <p className="text-sm text-ink-muted">
              A equipe da {commercialName} recebeu seus dados e entrara em
              contato em breve.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader className="flex-col items-start gap-1.5 border-b border-border pb-4">
        <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
          {commercialName}
        </p>
        <CardTitle className="text-xl">{title}</CardTitle>
        {description ? (
          <p className="text-sm text-ink-muted">{description}</p>
        ) : null}
      </CardHeader>

      <CardContent className="pt-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            name="_website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
            aria-hidden="true"
          />

          {fields.map((field) => {
            const val = values[field.key] ?? "";
            const err = fieldErrors[field.key];
            return (
              <div key={field.key} className="space-y-1.5">
                <label
                  htmlFor={`field_${field.key}`}
                  className="block text-sm font-medium text-ink"
                >
                  {field.label}
                  {field.required ? (
                    <span className="ml-1 text-danger">*</span>
                  ) : null}
                </label>

                {field.type === "textarea" ? (
                  <Textarea
                    id={`field_${field.key}`}
                    value={val}
                    required={field.required}
                    placeholder={field.placeholder}
                    onChange={(e) => setValue(field.key, e.target.value)}
                  />
                ) : field.type === "select" ? (
                  <Select
                    id={`field_${field.key}`}
                    value={val}
                    required={field.required}
                    onChange={(e) => setValue(field.key, e.target.value)}
                  >
                    <option value="">Selecione...</option>
                    {(field.options ?? []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Input
                    id={`field_${field.key}`}
                    type={field.type}
                    value={val}
                    required={field.required}
                    placeholder={field.placeholder}
                    onChange={(e) => setValue(field.key, e.target.value)}
                  />
                )}

                {err ? <p className="text-xs text-danger">{err}</p> : null}
              </div>
            );
          })}

          {errorMessage ? (
            <p className="rounded-[var(--radius-brand)] border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
              {errorMessage}
            </p>
          ) : null}

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? "Enviando..." : "Enviar solicitacao"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
