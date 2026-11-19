import type {
  FieldValidator,
  PathKind,
  SchemaPath,
  SchemaPathRules,
  ValidationError,
} from '@angular/forms/signals';
import { AuthError } from '../../domain/errors/auth.error';
import { PASSWORD_RULES } from './password-rules';

type FieldError = ValidationError.WithoutFieldTree;

export function nameError(value: string): FieldError | null {
  const name = value.trim();
  if (name.length === 0) {
    return { kind: 'required', message: 'El nombre es obligatorio' };
  }
  if (name.length < 2) {
    return { kind: 'minLength', message: 'El nombre debe tener al menos 2 caracteres' };
  }
  return null;
}

export const nameValidator: FieldValidator<string> = ({ value }) => nameError(value());

export function passwordRuleErrors(password: string): FieldError[] | null {
  if (password.length === 0) return null;
  const missing = PASSWORD_RULES.filter((rule) => !rule.test.test(password)).map((rule) => ({
    kind: 'password',
    message: rule.message,
  }));
  return missing.length > 0 ? missing : null;
}

export const strongPasswordValidator: FieldValidator<string> = ({ value }) =>
  passwordRuleErrors(value());

export function mismatchError(confirm: string, source: string): FieldError | null {
  return confirm !== source ? { kind: 'mismatch', message: 'Las contraseñas no coinciden' } : null;
}

export function confirmationMismatchValidator<TPathKind extends PathKind>(
  source: SchemaPath<string, SchemaPathRules.Supported, TPathKind>,
): FieldValidator<string, TPathKind> {
  return ({ value, valueOf }) => mismatchError(value(), valueOf(source));
}

export function viewMessage(error: unknown, fallback: string): string {
  return error instanceof AuthError ? error.message : fallback;
}

export function focusFirstInvalidField(
  candidates: ReadonlyArray<{ id: string; invalid: boolean }>,
): void {
  const first = candidates.find((candidate) => candidate.invalid);
  if (first) {
    document.getElementById(first.id)?.focus();
  }
}
