import React from 'react';
import type { IMarriageDisplay } from '@src/features/marry/types';
import { Leaderboard, type PageData } from '@src/shared/components/Leaderboard';

function entry(r: IMarriageDisplay) {
  return {
    people: [
      { name: r.nickA || r.spouseA, avatar: r.avatarA },
      { name: r.nickB || r.spouseB, avatar: r.avatarB },
    ],
    score: r.favor,
  };
}
export default function LoverRank({
  data,
}: {
  data: PageData<IMarriageDisplay> & { loverSum: number; pageSum?: number };
  theme?: string;
}) {
  return (
    <Leaderboard
      kind="love"
      pages={data.pageSum}
      page={{ ...data, mine: data.mine && entry(data.mine), list: data.list.map(entry) }}
    />
  );
}
