"use client";

import { useRef, type FormEvent } from "react";
import { Artwork } from "./motion";

const fields = {
  name: {
    label: "First name",
    prompt: "Let’s start with the basics. Type in your first name.",
    type: "text",
    autoComplete: "given-name",
  },
  email: {
    label: "Email address",
    prompt: "How should we contact you? Type in your email address.",
    type: "email",
    autoComplete: "email",
  },
} as const;

export function Field({ field, value, error, onEdit, onSubmit, reduced }: {
  field: keyof typeof fields;
  value: string;
  error: string;
  onEdit: (value: string) => void;
  onSubmit: (value: string) => void;
  reduced: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const { label, prompt, type, autoComplete } = fields[field];
  const errorId = `${field}-error`;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(input.current?.value ?? value);
    input.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <div className="stage-main compact-main">
        <Artwork variant="field" reduced={reduced} />
        <h1 className="compact-heading" id={`${field}-prompt`}>{prompt}</h1>
      </div>
      <form className="stage-footer field-form" onSubmit={submit} noValidate>
        <label className="visually-hidden" htmlFor={field}>{label}</label>
        <div className="field-shell" data-invalid={!!error} data-empty={!value}>
          <input
            ref={input}
            data-step-focus
            id={field}
            name={field}
            type={type}
            autoComplete={autoComplete}
            autoCapitalize={field === "name" ? "words" : "none"}
            spellCheck={false}
            enterKeyHint={field === "name" ? "next" : "done"}
            required
            value={value}
            onChange={(event) => onEdit(event.currentTarget.value)}
            placeholder={label}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
          <button className="field-submit" type="submit" aria-label={`Submit ${label.toLowerCase()}`}>
            <span className="arrow arrow--up" aria-hidden="true" />
          </button>
        </div>
        {error && <p className="field-error" id={errorId} role="alert">{error}</p>}
      </form>
    </>
  );
}
