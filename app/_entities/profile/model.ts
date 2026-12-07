import { ProfileType } from '../auth/model';

export interface ProfileRequest {
  accountId: string;
  name: string;
  profileType: ProfileType;
}
