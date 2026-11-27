import { User } from '../../users/entities/user.entity';
import { SessionType } from './session.type';

export interface RequestType {
  session?: SessionType;
  user?: User;
}
