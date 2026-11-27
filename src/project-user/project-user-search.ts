import { FindOptionsWhere, ILike } from 'typeorm';

import { ProjectUser } from './entities/project-user.entity';

export function searchProjectUsers(query: string): FindOptionsWhere<ProjectUser>[] {
  const like = ILike(`%${query}%`);
  return [
    { oib: like },
    { childName: like },
    { childSurname: like },
    { guardianName: like },
    { guardianSurname: like },
    { email: like },
    { mobilePhone: like },
    { school: like },
    { address: like },
    { city: like },
  ];
}
