/** The site's own X account, credited as "via" on posts and in twitter:site. */
export const SITE_X = "asstandings";

/* Official X accounts of current NHL franchises, by abbreviation. Relocated or renamed
   franchises (ATL, PHX, ARI) are left out so old seasons keep their era's name. */
export const NHL_X: Record<string, string> = {
  ANA: "AnaheimDucks", BOS: "NHLBruins", BUF: "BuffaloSabres", CGY: "NHLFlames", CAR: "Canes", CHI: "NHLBlackhawks",
  COL: "Avalanche", CBJ: "BlueJacketsNHL", DAL: "DallasStars", DET: "DetroitRedWings", EDM: "EdmontonOilers", FLA: "FlaPanthers",
  LAK: "LAKings", MIN: "mnwild", MTL: "CanadiensMTL", NSH: "PredsNHL", NJD: "NJDevils", NYI: "NYIslanders",
  NYR: "NYRangers", OTT: "Senators", PHI: "NHLFlyers", PIT: "penguins", SJS: "SanJoseSharks", SEA: "SeattleKraken",
  STL: "StLouisBlues", TBL: "TBLightning", TOR: "MapleLeafs", UTA: "utahmammoth", VAN: "Canucks", VGK: "GoldenKnights",
  WSH: "Capitals", WPG: "NHLJets",
};

export const xHandle = (ab: string) => (NHL_X[ab] ? `@${NHL_X[ab]}` : undefined);
