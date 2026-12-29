export default class LuckHandler {
  static luckyStar(starCount: number) {
    let luckyStr = '';
    for (let i = 1; i <= 7; i++) {
      if (i <= starCount) {
        luckyStr += '★';
      } else {
        luckyStr += '✰';
      }
    }
    return luckyStr;
  }

  static starsColor(starCount: number) {
    if (starCount <= 1) {
      return 'red';
    } else if (starCount <= 4) {
      return 'orange';
    } else {
      return 'green';
    }
  }

  static luckySummary(starCount: number, lots) {
    if (starCount <= 1) {
      const xiong = lots.filter((item) => item.fortuneSummary == '凶');
      const randomNum = Math.floor(Math.random() * xiong.length);
      return xiong[randomNum];
    } else if (starCount <= 3) {
      const mo = lots.filter((item) => item.fortuneSummary == '末吉');
      const randomNum = Math.floor(Math.random() * mo.length);
      return mo[randomNum];
    } else if (starCount <= 4) {
      const ji = lots.filter((item) => item.fortuneSummary == '吉');
      const randomNum = Math.floor(Math.random() * ji.length);
      return ji[randomNum];
    } else if (starCount <= 5) {
      const zhong = lots.filter((item) => item.fortuneSummary == '中吉');
      const randomNum = Math.floor(Math.random() * zhong.length);
      return zhong[randomNum];
    } else {
      const daji = lots.filter((item) => item.fortuneSummary == '大吉');
      const randomNum = Math.floor(Math.random() * daji.length);
      return daji[randomNum];
    }
  }

  constructor(private strUser: string) {
    this.strUser = strUser;
  }

  playerObj(luckRecord) {
    return luckRecord[this.strUser];
  }

  getTodayLuck(luckRecord) {
    return luckRecord[this.strUser].list[luckRecord[this.strUser].list.length - 1];
  }

  luckySummary(starCount: number, lots) {
    return LuckHandler.luckySummary(starCount, lots);
  }

  starsColor(starCount: number) {
    return LuckHandler.starsColor(starCount);
  }

  luckyStar(starCount: number) {
    return LuckHandler.luckyStar(starCount);
  }
}
