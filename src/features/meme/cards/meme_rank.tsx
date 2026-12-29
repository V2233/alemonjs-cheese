import React from 'react';
import { Leaderboard, type PageData } from '@src/shared/components/Leaderboard';
interface IPlayerData {
  avatar: string;
  playerId: string;
  score: number;
  nick: string;
}

function entry(r: IPlayerData) {
  return { people: [{ name: r.nick || r.playerId, avatar: r.avatar }], score: r.score };
}
export default function Rank({ data }: { data: PageData<IPlayerData>; theme?: string }) {
  return (
    <Leaderboard
      kind="meme"
      page={{ ...data, mine: data.mine && entry(data.mine), list: data.list.map(entry) }}
    />
  );
}
