import { Injectable } from '@nestjs/common';
import type { Mailable } from '@nestjs/mail';
import type { EmailVerificationLink, PasswordResetLink } from '@nestjs/authentication';

export class VerifyEmailMail implements Mailable<EmailVerificationLink> {
  render({ url }: EmailVerificationLink) {
    return {
      subject: 'Confirma tu correo electrónico',
      html: `<p>Confirma el correo de tu cuenta:</p><p><a href="${url}">Confirmar mi correo</a></p><p>Si no creaste una cuenta, ignora este email.</p>`,
    };
  }
}

export class PasswordResetMail implements Mailable<PasswordResetLink> {
  render({ url }: PasswordResetLink) {
    return {
      subject: 'Restablece tu contraseña',
      html: `<p>Alguien pidió restablecer la contraseña de tu cuenta.</p><p><a href="${url}">Elegir nueva contraseña</a></p><p>El enlace funciona una vez, por una hora. Si no fuiste tú, ignora este email.</p>`,
    };
  }
}