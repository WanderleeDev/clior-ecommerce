import type { PetType, User } from '../../domain/models/auth.model';

/** Shape delivered by the gateway: sign-in/refresh return tokens; GET /me returns identity. */
export interface ApiUser {
  id: string;
  email: string;
  name: string;
  role?: string;
  roles?: string[];
  petType?: string | null;
  createdAt?: string;
  emailVerifiedAt?: string | null;
}

const PET_LABELS: Record<PetType, string> = {
  dog: 'Perro',
  cat: 'Gato',
  small_pet: 'Mascota pequeña',
};

const MEMBER_SINCE = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' });

export function toUser(api: ApiUser): User {
  const petType = isPetType(api.petType ?? null) ? (api.petType as PetType) : null;
  const createdAt = api.createdAt ?? new Date(0).toISOString();
  return {
    id: api.id,
    email: api.email,
    name: api.name,
    role: api.role ?? api.roles?.[0] ?? 'customer',
    petType,
    createdAt,
    pet: petType ? PET_LABELS[petType] : undefined,
    memberSince: api.createdAt ? MEMBER_SINCE.format(new Date(api.createdAt)) : undefined,
  };
}

function isPetType(value: string | null): value is PetType {
  return value === 'dog' || value === 'cat' || value === 'small_pet';
}
