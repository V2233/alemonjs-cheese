import { createMarriage, findMarriageByUser, hasMarriage } from './marriage';
import { getPartner } from '../utils/pair';
export function matchPartner(userId: string, members: string[], marryAsFirst = true) {
  const current = findMarriageByUser(userId);
  if (current) return { status: 'existing', partner: getPartner(current, userId) } as const;
  const singles = members.filter((id) => id !== userId && !hasMarriage(id));
  if (!singles.length) return { status: 'empty', partner: '' } as const;
  const partner = singles[Math.floor(Math.random() * singles.length)];
  if (marryAsFirst) createMarriage(userId, partner);
  else createMarriage(partner, userId);
  return { status: 'created', partner } as const;
}
