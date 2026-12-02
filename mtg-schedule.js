// 今後の予定（大型大会・ローテーション）。発売予定はScryfallのセット一覧から自動で作るので、ここには載せない。
// 更新したら node scripts/update-asset-hashes.mjs を実行する。日付は現地日付（YYYY-MM-DD）。
// checkedAt: 公式の発表を最後に確かめた日。domestic: true は日本国内の大会（「国内」で絞り込める）。
// links: 公式ページが複数あるときの追加リンク（label と url）。
window.MTG_SCHEDULE = {
  checkedAt: "2026-12-03",
  // 発売予定に添える情報（セット略号ごと）。
  releaseNotes: {
    nau: {
      detail: "プレリリース：1月29日～2月4日／MTGアリーナ：2月2日",
      url: "https://magic.wizards.com/ja/news/feature/collecting-nauctis-the-sunken-realm",
    },
  },
  events: [
    {
      id: "rotation-2027-standard",
      type: "rotation",
      date: "2027-01-29",
      title: "スタンダード・ローテーション",
      detail: "紙は1月29日、MTGアリーナは2月2日（『ノークティス：深淵の水府』と同時）。『ファウンデーションズ』は残ります。",
      format: "standard",
      // 落ちるセット（Scryfallの略号）。
      leavingSets: ["woe", "lci", "mkm", "otj", "big", "blb", "dsk"],
      url: "https://magic.wizards.com/en/news/announcements/banned-and-restricted-october-12-2026",
    },
    {
      id: "pc-aichi-2027",
      type: "event",
      domestic: true,
      date: "2027-02-06", endDate: "2027-02-07",
      title: "プレイヤーズコンベンション愛知2027",
      place: "日本・愛知県（主催：BIG MAGIC）",
      detail: "チャンピオンズカップファイナル（シーズン5 ラウンド2・スタンダード、地域選手権）を併催。上位16名は東京のプロツアーへ。デッキリスト提出期限：2月5日 22:00",
      url: "https://mtg-jp.com/events/detail/0000053/",
      links: [{ label: "チャンピオンズカップファイナルの大会概要", url: "https://ssl.bigmagic.net/championscup/factsheet-final-season5?round=2" }],
    },
    {
      id: "pt-nauctis-2027",
      type: "event",
      date: "2027-02-26", endDate: "2027-02-28",
      title: "プロツアー『ノークティス』",
      place: "アメリカ・デトロイト（MagicCon: Detroit）",
      detail: "ノークティス ブースター・ドラフト／モダン",
      url: "https://magic.wizards.com/en/news/announcements/magiccon-heads-to-japan-europe-and-the-us-in-2027",
    },
    {
      id: "spotlight-nauctis-zagreb-2027",
      type: "event",
      date: "2027-03-13", endDate: "2027-03-14",
      title: "Magic Spotlight: Nauctis",
      place: "クロアチア・ザグレブ",
      url: "https://magic.wizards.com/ja/news/feature/collecting-nauctis-the-sunken-realm",
    },
    {
      id: "spotlight-nauctis-toronto-2027",
      type: "event",
      date: "2027-03-20", endDate: "2027-03-21",
      title: "Magic Spotlight: Nauctis",
      place: "カナダ・トロント",
      url: "https://magic.wizards.com/ja/news/feature/collecting-nauctis-the-sunken-realm",
    },
    {
      id: "pt-tokyo-2027",
      type: "event",
      date: "2027-05-14", endDate: "2027-05-16",
      domestic: true,
      title: "プロツアー（2027年 第2戦）",
      place: "日本・東京（MagicCon: Tokyo）",
      detail: "ブースター・ドラフト／スタンダード",
      url: "https://magic.wizards.com/en/news/announcements/magiccon-heads-to-japan-europe-and-the-us-in-2027",
    },
    {
      id: "limited-championship-2027",
      type: "event",
      date: "2027-06-18", endDate: "2027-06-20",
      title: "マジック・リミテッド・チャンピオンシップ",
      place: "アメリカ・ミネアポリス",
      url: "https://magic.wizards.com/en/news/announcements/magiccon-heads-to-japan-europe-and-the-us-in-2027",
    },
    {
      id: "spotlight-kamigawa-shizuoka-2027",
      type: "event",
      domestic: true,
      date: "2027-07-24", endDate: "2027-07-25",
      title: "Magic Spotlight: Kamigawa Titanbreach",
      place: "日本・静岡県（主催：BIG MAGIC）",
      detail: "リミテッド",
      url: "https://magic.wizards.com/en/news/announcements/everything-new-for-competitive-play-in-2027",
    },
    {
      id: "pt-las-vegas-2027",
      type: "event",
      date: "2027-08-27", endDate: "2027-08-29",
      title: "プロツアー（2027年 第3戦）",
      place: "アメリカ・ラスベガス（MagicCon: Las Vegas）",
      detail: "ブースター・ドラフト／スタンダード",
      url: "https://magic.wizards.com/en/news/announcements/magiccon-heads-to-japan-europe-and-the-us-in-2027",
    },
    {
      id: "worlds-33-2027",
      type: "event",
      date: "2027-12-03", endDate: "2027-12-05",
      title: "マジック世界選手権33",
      place: "オランダ・アムステルダム（MagicCon: Amsterdam）",
      detail: "ブースター・ドラフト／スタンダード",
      url: "https://magic.wizards.com/en/news/announcements/magiccon-heads-to-japan-europe-and-the-us-in-2027",
    },
  ],
};
