import React from 'react';
import { Leaderboard, type PageData } from '@src/shared/components/Leaderboard';
interface IPlayerData {
  avatar: string;
  playerId: string;
  nick: string;
  debris: number;
  isTested: boolean;
  luckColor: string;
  luckyStar: string;
}

function entry(r: IPlayerData) {
  return {
    people: [{ name: r.nick || r.playerId, avatar: r.avatar }],
    score: r.debris,
    stars: r.isTested ? r.luckyStar : undefined,
  };
}
export default function Rank({ data }: { data: PageData<IPlayerData>; theme?: string }) {
  return (
    <Leaderboard
      kind="luck"
      page={{ ...data, mine: data.mine && entry(data.mine), list: data.list.map(entry) }}
    />
  );
}
