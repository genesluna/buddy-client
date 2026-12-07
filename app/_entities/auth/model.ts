export interface AuthRequest {
  email: string;
  password: string;
}

export type ProfileType = 'USER' | 'SHELTER';

export interface ProfileResponse {
  name: string;
  description: string | null;
  profileType: ProfileType;
}

export interface AuthResponse {
  profiles: ProfileResponse[];
}

export interface CurrentAccount {
  accountId: string;
  email: string;
  isVerified: boolean;
  profiles: ProfileResponse[];
}
