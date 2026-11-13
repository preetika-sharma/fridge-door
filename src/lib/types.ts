export type Role = 'admin' | 'adult' | 'kid';

export type Profile = {
  id: string;
  display_name: string;
  avatar_url: string | null;
  color: string;
};

export type Household = {
  id: string;
  name: string;
  emoji: string;
  color: string;
};

export type MyHousehold = Household & { role: Role };

export type Member = {
  role: Role;
  joined_at: string;
  profile: Profile;
};

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Admin',
  adult: 'Adult',
  kid: 'Kid',
};
