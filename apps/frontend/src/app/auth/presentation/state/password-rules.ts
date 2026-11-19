export const PASSWORD_RULES: ReadonlyArray<{ test: RegExp; message: string }> = [
  { test: /[a-z]/, message: 'Debe incluir al menos una minúscula' },
  { test: /[A-Z]/, message: 'Debe incluir al menos una mayúscula' },
  { test: /\d/, message: 'Debe incluir al menos un número' },
  { test: /[^A-Za-z0-9]/, message: 'Debe incluir al menos un símbolo (ej. ! # $)' },
];
