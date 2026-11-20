import { TestBed } from '@angular/core/testing';
import { AuthError } from '../../domain/errors/auth.error';
import {
  focusFirstInvalidField,
  mismatchError,
  nameError,
  passwordRuleErrors,
  viewMessage,
} from './form-helpers';
import { createResendController } from './resend-cooldown';

describe('auth form helpers', () => {
  describe('nameError', () => {
    it('requires a non-blank name and enforces the two-character minimum after trimming', () => {
      expect(nameError('')).toEqual({ kind: 'required', message: 'El nombre es obligatorio' });
      expect(nameError('   ')).toEqual({ kind: 'required', message: 'El nombre es obligatorio' });
      expect(nameError(' A ')).toEqual({
        kind: 'minLength',
        message: 'El nombre debe tener al menos 2 caracteres',
      });
      expect(nameError('  Maria  ')).toBeNull();
    });
  });

  describe('passwordRuleErrors', () => {
    it('reports every unmet shared rule with the exact copy and skips an empty password', () => {
      expect(passwordRuleErrors('')).toBeNull();
      expect(passwordRuleErrors('onlylowercase')).toEqual([
        { kind: 'password', message: 'Debe incluir al menos una mayúscula' },
        { kind: 'password', message: 'Debe incluir al menos un número' },
        { kind: 'password', message: 'Debe incluir al menos un símbolo (ej. ! # $)' },
      ]);
      expect(passwordRuleErrors('Secure-password1!')).toBeNull();
    });
  });

  describe('mismatchError', () => {
    it('flags a confirmation that differs from the source and accepts an exact match', () => {
      expect(mismatchError('one', 'two')).toEqual({
        kind: 'mismatch',
        message: 'Las contraseñas no coinciden',
      });
      expect(mismatchError('same', 'same')).toBeNull();
    });
  });

  describe('viewMessage', () => {
    it('uses the translated AuthError message and falls back for other failures', () => {
      expect(
        viewMessage(new AuthError('email_taken', 'Ese email ya está registrado.'), 'fallback'),
      ).toBe('Ese email ya está registrado.');
      expect(viewMessage(new Error('boom'), 'fallback')).toBe('fallback');
      expect(viewMessage(null, 'fallback')).toBe('fallback');
    });
  });

  describe('focusFirstInvalidField', () => {
    it('focuses the first invalid field and leaves the DOM alone when all are valid', () => {
      document.body.innerHTML = '<input id="helper-name"><input id="helper-email">';
      const focus = vi.spyOn(document.getElementById('helper-email') as HTMLInputElement, 'focus');

      focusFirstInvalidField([
        { id: 'helper-name', invalid: false },
        { id: 'helper-email', invalid: true },
      ]);
      expect(focus).toHaveBeenCalledOnce();

      focusFirstInvalidField([{ id: 'helper-name', invalid: false }]);
      expect(focus).toHaveBeenCalledOnce();

      focus.mockRestore();
      document.body.innerHTML = '';
    });
  });

  describe('resend controller', () => {
    it('exposes busy-aware copy, blocks repeat work and starts the cooldown', async () => {
      vi.useFakeTimers();
      try {
        const controller = TestBed.runInInjectionContext(() => createResendController());
        expect(controller.label()).toBe('Reenviar correo');

        controller.busy.set(true);
        expect(controller.label()).toBe('Reenviando…');
        controller.busy.set(false);

        let calls = 0;
        await controller.run(async () => {
          calls++;
        });
        expect(calls).toBe(1);
        expect(controller.busy()).toBe(false);
        expect(controller.cooldown()).toBe(60);
        expect(controller.label()).toBe('Reenviar en 60s');

        await controller.run(async () => {
          calls++;
        });
        expect(calls).toBe(1);
      } finally {
        vi.useRealTimers();
      }
    });
  });
});


describe('viewMessage typed-error boundary', () => {
  it('uses the translated AuthError message and falls back for a plain Error', () => {
    expect(viewMessage(new AuthError('unknown', 'Mensaje mapeado'), 'fallback')).toBe('Mensaje mapeado');
    expect(viewMessage(new Error('raw backend detail'), 'fallback')).toBe('fallback');
    expect(viewMessage(null, 'fallback')).toBe('fallback');
  });
});
