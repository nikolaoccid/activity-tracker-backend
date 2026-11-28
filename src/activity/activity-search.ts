import { FindOptionsWhere, ILike } from 'typeorm';

import { Activity } from './entities/activity.entity';

/** Text search over the activity name and its club's name and e-mail, combined with the other filters. */
export function matchingActivities(
  text: string,
  base: FindOptionsWhere<Activity>,
): FindOptionsWhere<Activity>[] {
  const like = ILike(`%${text}%`);
  return [
    { ...base, activityName: like },
    { ...base, projectAssociate: { clubName: like } },
    { ...base, projectAssociate: { email: like } },
  ];
}
