/* ============================================================================
   1) DATA LAYER (database.js)
   ============================================================================ */
/* ============================================================================
   eFootball Tournament Master — database.js
   Local data layer. Everything is persisted to localStorage (auto-save).
   No backend required — this file IS the database.
   ============================================================================ */

const DB_KEY = "eftm_database_v1";

/* ---------------------------------------------------------------------------
   League catalogue — each league carries its own identity (colors, trophy,
   emblem). Selecting "league" as a tournament type asks for one of these.
--------------------------------------------------------------------------- */
const LEAGUES = [
  { id: "epl",     name: "الدوري الإنجليزي الممتاز", flag: "🏴",  trophy: "🏆",
    colors: { primary: "#3D0C5F", secondary: "#B400E0", accent: "#F5C518" } },
  { id: "laliga",  name: "الدوري الإسباني",           flag: "🇪🇸", trophy: "🏆",
    colors: { primary: "#8B0F16", secondary: "#EE2737", accent: "#FFB400" } },
  { id: "seriea",  name: "الدوري الإيطالي",           flag: "🇮🇹", trophy: "🏆",
    colors: { primary: "#00385E", secondary: "#0090D4", accent: "#3AC7A0" } },
  { id: "bundes",  name: "الدوري الألماني",           flag: "🇩🇪", trophy: "🏆",
    colors: { primary: "#8A0303", secondary: "#D3010C", accent: "#F5C518" } },
  { id: "ligue1",  name: "الدوري الفرنسي",            flag: "🇫🇷", trophy: "🏆",
    colors: { primary: "#091C3E", secondary: "#1E64C8", accent: "#DAE025" } },
  { id: "roshn",   name: "دوري روشن السعودي",         flag: "🇸🇦", trophy: "🏆",
    colors: { primary: "#0B3D2E", secondary: "#1B8A5A", accent: "#F5C518" } },
  { id: "egypt",   name: "الدوري المصري",             flag: "🇪🇬", trophy: "🏆",
    colors: { primary: "#3A0A0A", secondary: "#C8102E", accent: "#F5C518" } },
  { id: "mls",     name: "الدوري الأمريكي",           flag: "🇺🇸", trophy: "🏆",
    colors: { primary: "#0A1E3F", secondary: "#B0192A", accent: "#5FA8FF" } },
  { id: "liga_pt", name: "الدوري البرتغالي",          flag: "🇵🇹", trophy: "🏆",
    colors: { primary: "#0B4B2E", secondary: "#1B8A4A", accent: "#F5C518" } },
  { id: "eredivi", name: "الدوري الهولندي",           flag: "🇳🇱", trophy: "🏆",
    colors: { primary: "#B3400A", secondary: "#FF6A00", accent: "#1E1E1E" } },
  { id: "custom",  name: "دوري مخصص",                 flag: "🌍", trophy: "🏆",
    colors: { primary: "#0E3A5F", secondary: "#16E37A", accent: "#F4B942" } },
];

/* ---------------------------------------------------------------------------
   Cup catalogue — international / continental competitions. These always
   use the group-stage + knockout format (never plain round-robin), matching
   how real-world tournaments like the World Cup actually work.
--------------------------------------------------------------------------- */
const CUPS = [
  { id: "world_cup", name: "كأس العالم",               flag: "🌍", trophy: "🏆",
    colors: { primary: "#0A2F5C", secondary: "#F4B942", accent: "#EE2737" } },
  { id: "champions", name: "دوري أبطال أوروبا",         flag: "⭐", trophy: "🏆",
    colors: { primary: "#0A0F3D", secondary: "#4FD6FF", accent: "#F4B942" } },
  { id: "europa",     name: "الدوري الأوروبي",          flag: "🟠", trophy: "🏆",
    colors: { primary: "#5C1A0A", secondary: "#FF6A1A", accent: "#F4B942" } },
  { id: "euro",       name: "يورو",                     flag: "🇪🇺", trophy: "🏆",
    colors: { primary: "#0B3D6B", secondary: "#16E37A", accent: "#F4B942" } },
  { id: "custom_cup", name: "كأس مخصص",                 flag: "🏆", trophy: "🏆",
    colors: { primary: "#3D0C5F", secondary: "#B400E0", accent: "#F4B942" } },
];

/* Default theme used outside any league context */
const DEFAULT_THEME = { primary: "#0E3A5F", secondary: "#16E37A", accent: "#F4B942" };

const TEAMS = {
  "epl": [
    {
      "id": "man_city",
      "name": "مانشستر سيتي",
      "colors": {
        "primary": "#6CABDD",
        "secondary": "#1C2C5B"
      }
    },
    {
      "id": "man_utd",
      "name": "مانشستر يونايتد",
      "colors": {
        "primary": "#DA291C",
        "secondary": "#FBE122"
      }
    },
    {
      "id": "liverpool",
      "name": "ليفربول",
      "colors": {
        "primary": "#C8102E",
        "secondary": "#00B2A9"
      }
    },
    {
      "id": "chelsea",
      "name": "تشيلسي",
      "colors": {
        "primary": "#034694",
        "secondary": "#DBA111"
      }
    },
    {
      "id": "arsenal",
      "name": "أرسنال",
      "colors": {
        "primary": "#EF0107",
        "secondary": "#063672"
      }
    },
    {
      "id": "spurs",
      "name": "توتنهام هوتسبير",
      "colors": {
        "primary": "#132257",
        "secondary": "#FFFFFF"
      }
    },
    {
      "id": "newcastle",
      "name": "نيوكاسل يونايتد",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "aston_villa",
      "name": "أستون فيلا",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "brighton",
      "name": "برايتون",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "west_ham",
      "name": "وست هام يونايتد",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "everton",
      "name": "إيفرتون",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "wolves",
      "name": "وولفرهامبتون",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "crystal_palace",
      "name": "كريستال بالاس",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "fulham",
      "name": "فولهام",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    },
    {
      "id": "brentford",
      "name": "برينتفورد",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "nottm_forest",
      "name": "نوتنجهام فورست",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "bournemouth",
      "name": "بورنموث",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      }
    },
    {
      "id": "leicester",
      "name": "ليستر سيتي",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    }
  ],
  "laliga": [
    {
      "id": "real_madrid",
      "name": "ريال مدريد",
      "colors": {
        "primary": "#FFFFFF",
        "secondary": "#FEBE10"
      }
    },
    {
      "id": "barcelona",
      "name": "برشلونة",
      "colors": {
        "primary": "#A50044",
        "secondary": "#004D98"
      }
    },
    {
      "id": "atletico_madrid",
      "name": "أتلتيكو مدريد",
      "colors": {
        "primary": "#CB3524",
        "secondary": "#272E61"
      }
    },
    {
      "id": "sevilla",
      "name": "إشبيلية",
      "colors": {
        "primary": "#3A5F8A",
        "secondary": "#16324A"
      }
    },
    {
      "id": "real_sociedad",
      "name": "ريال سوسييداد",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      }
    },
    {
      "id": "real_betis",
      "name": "ريال بيتيس",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "villarreal",
      "name": "فياريال",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      }
    },
    {
      "id": "athletic_bilbao",
      "name": "أتلتيك بلباو",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      }
    },
    {
      "id": "valencia",
      "name": "فالنسيا",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "celta_vigo",
      "name": "سلتا فيجو",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    },
    {
      "id": "osasuna",
      "name": "أوساسونا",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "girona",
      "name": "خيرونا",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "rayo_vallecano",
      "name": "رايو فاليكانو",
      "colors": {
        "primary": "#0A6E6E",
        "secondary": "#053A3A"
      }
    },
    {
      "id": "mallorca",
      "name": "ملقا",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      }
    },
    {
      "id": "getafe",
      "name": "خيتافي",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "alaves",
      "name": "ألافيس",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      }
    },
    {
      "id": "las_palmas",
      "name": "لاس بالماس",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "cadiz",
      "name": "قادش",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    },
    {
      "id": "almeria",
      "name": "ألميريا",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      }
    },
    {
      "id": "granada",
      "name": "غرناطة",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      }
    }
  ],
  "seriea": [
    {
      "id": "juventus",
      "name": "يوفنتوس",
      "colors": {
        "primary": "#000000",
        "secondary": "#FFFFFF"
      }
    },
    {
      "id": "inter_milan",
      "name": "إنتر ميلان",
      "colors": {
        "primary": "#0068A8",
        "secondary": "#000000"
      }
    },
    {
      "id": "ac_milan",
      "name": "إيه سي ميلان",
      "colors": {
        "primary": "#FB090B",
        "secondary": "#000000"
      }
    },
    {
      "id": "napoli",
      "name": "نابولي",
      "colors": {
        "primary": "#12A0D7",
        "secondary": "#003C71"
      }
    },
    {
      "id": "roma",
      "name": "روما",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "lazio",
      "name": "لاتسيو",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      }
    },
    {
      "id": "atalanta",
      "name": "أتالانتا",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "fiorentina",
      "name": "فيورنتينا",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    },
    {
      "id": "torino",
      "name": "تورينو",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    },
    {
      "id": "bologna",
      "name": "بولونيا",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      }
    },
    {
      "id": "sassuolo",
      "name": "ساسولو",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      }
    },
    {
      "id": "udinese",
      "name": "أودينيزي",
      "colors": {
        "primary": "#0A6E6E",
        "secondary": "#053A3A"
      }
    },
    {
      "id": "genoa",
      "name": "جنوى",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      }
    },
    {
      "id": "hellas_verona",
      "name": "هيلاس فيرونا",
      "colors": {
        "primary": "#0A6E6E",
        "secondary": "#053A3A"
      }
    },
    {
      "id": "cagliari",
      "name": "كالياري",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      }
    },
    {
      "id": "empoli",
      "name": "إمبولي",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "lecce",
      "name": "ليتشي",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "monza",
      "name": "مونزا",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      }
    },
    {
      "id": "frosinone",
      "name": "فروزينوني",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      }
    },
    {
      "id": "salernitana",
      "name": "ساليرنيتانا",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    }
  ],
  "bundes": [
    {
      "id": "bayern",
      "name": "بايرن ميونخ",
      "colors": {
        "primary": "#DC052D",
        "secondary": "#0066B2"
      }
    },
    {
      "id": "dortmund",
      "name": "بوروسيا دورتموند",
      "colors": {
        "primary": "#FDE100",
        "secondary": "#1C1C1C"
      }
    },
    {
      "id": "leipzig",
      "name": "آر بي لايبزيج",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "leverkusen",
      "name": "باير ليفركوزن",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "gladbach",
      "name": "بوروسيا مونشنجلادباخ",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "frankfurt",
      "name": "آينتراخت فرانكفورت",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    },
    {
      "id": "wolfsburg",
      "name": "فولفسبورج",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "freiburg",
      "name": "فرايبورج",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "union_berlin",
      "name": "يونيون برلين",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "hoffenheim",
      "name": "هوفنهايم",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "mainz",
      "name": "ماينز 05",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "koln",
      "name": "كولن",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "augsburg",
      "name": "أوجسبورج",
      "colors": {
        "primary": "#3A5F8A",
        "secondary": "#16324A"
      }
    },
    {
      "id": "stuttgart",
      "name": "شتوتجارت",
      "colors": {
        "primary": "#3A5F8A",
        "secondary": "#16324A"
      }
    },
    {
      "id": "werder_bremen",
      "name": "فيردر بريمن",
      "colors": {
        "primary": "#0A6E6E",
        "secondary": "#053A3A"
      }
    },
    {
      "id": "bochum",
      "name": "بوخوم",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "heidenheim",
      "name": "هايدنهايم",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "darmstadt",
      "name": "دارمشتات",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "schalke",
      "name": "شالكه 04",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "hertha",
      "name": "هيرتا برلين",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    }
  ],
  "ligue1": [
    {
      "id": "psg",
      "name": "باريس سان جيرمان",
      "colors": {
        "primary": "#004170",
        "secondary": "#DA291C"
      }
    },
    {
      "id": "marseille",
      "name": "مارسيليا",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "lyon",
      "name": "ليون",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "monaco",
      "name": "موناكو",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      }
    },
    {
      "id": "lille",
      "name": "ليل",
      "colors": {
        "primary": "#3A5F8A",
        "secondary": "#16324A"
      }
    },
    {
      "id": "rennes",
      "name": "رين",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "nice",
      "name": "نيس",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      }
    },
    {
      "id": "lens",
      "name": "لانس",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "nantes",
      "name": "نانت",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    },
    {
      "id": "strasbourg",
      "name": "ستراسبورج",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "montpellier",
      "name": "مونبلييه",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "toulouse",
      "name": "تولوز",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "reims",
      "name": "ريمس",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "brest",
      "name": "بريست",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "le_havre",
      "name": "لوهافر",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "metz",
      "name": "ميتز",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "clermont",
      "name": "كليرمون",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "lorient",
      "name": "لوريان",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      }
    },
    {
      "id": "angers",
      "name": "أنجيه",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "auxerre",
      "name": "أوكسير",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    }
  ],
  "roshn": [
    {
      "id": "al_hilal",
      "name": "الهلال",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "al_nassr",
      "name": "النصر",
      "colors": {
        "primary": "#FCD116",
        "secondary": "#1C1C1C"
      }
    },
    {
      "id": "al_ittihad",
      "name": "الاتحاد",
      "colors": {
        "primary": "#1C1C1C",
        "secondary": "#F4B942"
      }
    },
    {
      "id": "al_ahli_sa",
      "name": "الأهلي السعودي",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      }
    },
    {
      "id": "al_shabab",
      "name": "الشباب",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      }
    },
    {
      "id": "al_ittifaq",
      "name": "الاتفاق",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "al_fateh",
      "name": "الفتح",
      "colors": {
        "primary": "#3A5F8A",
        "secondary": "#16324A"
      }
    },
    {
      "id": "al_taawoun",
      "name": "التعاون",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      }
    },
    {
      "id": "al_fayha",
      "name": "الفيحاء",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      }
    },
    {
      "id": "al_raed",
      "name": "الرائد",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "damac",
      "name": "ضمك",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "al_khaleej",
      "name": "الخليج",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "al_riyadh",
      "name": "الرياض",
      "colors": {
        "primary": "#0A6E6E",
        "secondary": "#053A3A"
      }
    },
    {
      "id": "al_wehda",
      "name": "الوحدة",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      }
    },
    {
      "id": "al_akhdoud",
      "name": "الأخدود",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "al_hazem",
      "name": "الحزم",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "al_orobah",
      "name": "العروبة",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "al_qadsiah",
      "name": "القادسية",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "al_taee",
      "name": "الطائي",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "abha",
      "name": "أبها",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      }
    }
  ],
  "egypt": [
    {
      "id": "al_ahly",
      "name": "الأهلي",
      "colors": {
        "primary": "#C8102E",
        "secondary": "#1C1C1C"
      }
    },
    {
      "id": "zamalek",
      "name": "الزمالك",
      "colors": {
        "primary": "#FFFFFF",
        "secondary": "#C8102E"
      }
    },
    {
      "id": "pyramids",
      "name": "بيراميدز",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    },
    {
      "id": "al_masry",
      "name": "المصري",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "ismaily",
      "name": "الإسماعيلي",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "enppi",
      "name": "إنبي",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "el_gouna",
      "name": "الجونة",
      "colors": {
        "primary": "#3A5F8A",
        "secondary": "#16324A"
      }
    },
    {
      "id": "ceramica",
      "name": "سيراميكا كليوباترا",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    },
    {
      "id": "future_fc",
      "name": "فيوتشر",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      }
    },
    {
      "id": "smouha",
      "name": "سموحة",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "ghazl_mahalla",
      "name": "غزل المحلة",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      }
    },
    {
      "id": "nbe",
      "name": "بنك الأهلي",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "zed_fc",
      "name": "زد",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    },
    {
      "id": "modern_sport",
      "name": "مودرن سبورت",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "baladeyet_mahalla",
      "name": "بلدية المحلة",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "ittihad_alex",
      "name": "الاتحاد السكندري",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "talaea",
      "name": "طلائع الجيش",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "wadi_degla",
      "name": "وادي دجلة",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      }
    },
    {
      "id": "el_dakhleya",
      "name": "الداخلية",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    },
    {
      "id": "haras_hodoud",
      "name": "حرس الحدود",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    }
  ],
  "mls": [
    {
      "id": "la_galaxy",
      "name": "إل إيه جالاكسي",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "lafc",
      "name": "لوس أنجلوس إف سي",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "inter_miami",
      "name": "إنتر ميامي",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      }
    },
    {
      "id": "seattle",
      "name": "سياتل ساوندرز",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "atlanta_utd",
      "name": "أتلانتا يونايتد",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "nycfc",
      "name": "نيويورك سيتي",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "ny_redbulls",
      "name": "نيويورك ريد بولز",
      "colors": {
        "primary": "#0A6E6E",
        "secondary": "#053A3A"
      }
    },
    {
      "id": "portland",
      "name": "بورتلاند تيمبرز",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "columbus",
      "name": "كولومبوس كرو",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "orlando",
      "name": "أورلاندو سيتي",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "toronto_fc",
      "name": "تورونتو إف سي",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      }
    },
    {
      "id": "philadelphia",
      "name": "فيلادلفيا يونيون",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "cincinnati",
      "name": "إف سي سينسيناتي",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "nashville",
      "name": "ناشفيل",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "austin_fc",
      "name": "أوستن إف سي",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      }
    },
    {
      "id": "rsl",
      "name": "ريال سولت ليك",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    },
    {
      "id": "sporting_kc",
      "name": "سبورتنج كانساس سيتي",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "minnesota",
      "name": "مينيسوتا يونايتد",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "charlotte",
      "name": "شارلوت إف سي",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "colorado",
      "name": "كولورادو رابيدز",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    }
  ],
  "liga_pt": [
    {
      "id": "benfica",
      "name": "بنفيكا",
      "colors": {
        "primary": "#3A5F8A",
        "secondary": "#16324A"
      }
    },
    {
      "id": "porto",
      "name": "بورتو",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      }
    },
    {
      "id": "sporting_cp",
      "name": "سبورتينج لشبونة",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "braga",
      "name": "براجا",
      "colors": {
        "primary": "#0A6E6E",
        "secondary": "#053A3A"
      }
    },
    {
      "id": "guimaraes",
      "name": "فيتوريا جيماريش",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "boavista",
      "name": "بوافيستا",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "famalicao",
      "name": "فامالیکاو",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "moreirense",
      "name": "موریرنسي",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "rio_ave",
      "name": "ريو آفي",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "estoril",
      "name": "إستوريل",
      "colors": {
        "primary": "#3A5F8A",
        "secondary": "#16324A"
      }
    },
    {
      "id": "gil_vicente",
      "name": "جيل فيسنتي",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      }
    },
    {
      "id": "arouca",
      "name": "أروكا",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "casa_pia",
      "name": "كاسا بيا",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "portimonense",
      "name": "بورتيمونينسي",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      }
    },
    {
      "id": "chaves",
      "name": "تشافيش",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "farense",
      "name": "فارينسي",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "estrela",
      "name": "إسترلا أمادورا",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "vizela",
      "name": "فيزيلا",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      }
    },
    {
      "id": "santa_clara",
      "name": "سانتا كلارا",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "nacional",
      "name": "ناسيونال",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    }
  ],
  "eredivi": [
    {
      "id": "ajax",
      "name": "أياكس",
      "colors": {
        "primary": "#D2122E",
        "secondary": "#FFFFFF"
      }
    },
    {
      "id": "psv",
      "name": "بي إس في آيندهوفن",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      }
    },
    {
      "id": "feyenoord",
      "name": "فينورد",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "az_alkmaar",
      "name": "إيه زد ألكمار",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      }
    },
    {
      "id": "twente",
      "name": "تفينتي",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "utrecht",
      "name": "أوتريخت",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "vitesse",
      "name": "فيتيس",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "heerenveen",
      "name": "هيرنفين",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    },
    {
      "id": "willem_ii",
      "name": "فيليم الثاني",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "nec",
      "name": "نايميخن",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "sparta_rotterdam",
      "name": "سبارتا روتردام",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      }
    },
    {
      "id": "go_ahead",
      "name": "جو أهيد إيجلز",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "pec_zwolle",
      "name": "بي إي سي زفوله",
      "colors": {
        "primary": "#3A5F8A",
        "secondary": "#16324A"
      }
    },
    {
      "id": "fortuna_sittard",
      "name": "فورتونا سيتارد",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    },
    {
      "id": "rkc_waalwijk",
      "name": "آر كيه سي فالفايك",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "heracles",
      "name": "هيراكليس ألميلو",
      "colors": {
        "primary": "#0A6E6E",
        "secondary": "#053A3A"
      }
    },
    {
      "id": "excelsior",
      "name": "إكسلسيور",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "volendam",
      "name": "فوليندام",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "almere_city",
      "name": "ألميري سيتي",
      "colors": {
        "primary": "#3A5F8A",
        "secondary": "#16324A"
      }
    },
    {
      "id": "nac_breda",
      "name": "إن إيه سي بريدا",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    }
  ],
  "world_cup": [
    {
      "id": "brazil",
      "name": "البرازيل",
      "colors": {
        "primary": "#FFDF00",
        "secondary": "#009739"
      },
      "flag": "🇧🇷"
    },
    {
      "id": "argentina",
      "name": "الأرجنتين",
      "colors": {
        "primary": "#75AADB",
        "secondary": "#FFFFFF"
      },
      "flag": "🇦🇷"
    },
    {
      "id": "france",
      "name": "فرنسا",
      "colors": {
        "primary": "#0055A4",
        "secondary": "#EF4135"
      },
      "flag": "🇫🇷"
    },
    {
      "id": "germany",
      "name": "ألمانيا",
      "colors": {
        "primary": "#1C1C1C",
        "secondary": "#DD0000"
      },
      "flag": "🇩🇪"
    },
    {
      "id": "spain",
      "name": "إسبانيا",
      "colors": {
        "primary": "#C60B1E",
        "secondary": "#FFC400"
      },
      "flag": "🇪🇸"
    },
    {
      "id": "england",
      "name": "إنجلترا",
      "colors": {
        "primary": "#FFFFFF",
        "secondary": "#CE1124"
      },
      "flag": "🏴󠁧󠁢󠁥󠁮󠁧󠁿"
    },
    {
      "id": "portugal",
      "name": "البرتغال",
      "colors": {
        "primary": "#046A38",
        "secondary": "#DA020E"
      },
      "flag": "🇵🇹"
    },
    {
      "id": "netherlands",
      "name": "هولندا",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      },
      "flag": "🇳🇱"
    },
    {
      "id": "italy",
      "name": "إيطاليا",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      },
      "flag": "🇮🇹"
    },
    {
      "id": "belgium",
      "name": "بلجيكا",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      },
      "flag": "🇧🇪"
    },
    {
      "id": "croatia",
      "name": "كرواتيا",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      },
      "flag": "🇭🇷"
    },
    {
      "id": "uruguay",
      "name": "الأوروجواي",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      },
      "flag": "🇺🇾"
    },
    {
      "id": "morocco",
      "name": "المغرب",
      "colors": {
        "primary": "#C1272D",
        "secondary": "#006233"
      },
      "flag": "🇲🇦"
    },
    {
      "id": "japan",
      "name": "اليابان",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      },
      "flag": "🇯🇵"
    },
    {
      "id": "south_korea",
      "name": "كوريا الجنوبية",
      "colors": {
        "primary": "#3A5F8A",
        "secondary": "#16324A"
      },
      "flag": "🇰🇷"
    },
    {
      "id": "usa",
      "name": "الولايات المتحدة",
      "colors": {
        "primary": "#0A6E6E",
        "secondary": "#053A3A"
      },
      "flag": "🇺🇸"
    },
    {
      "id": "mexico",
      "name": "المكسيك",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      },
      "flag": "🇲🇽"
    },
    {
      "id": "senegal",
      "name": "السنغال",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      },
      "flag": "🇸🇳"
    },
    {
      "id": "ghana",
      "name": "غانا",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      },
      "flag": "🇬🇭"
    },
    {
      "id": "nigeria",
      "name": "نيجيريا",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      },
      "flag": "🇳🇬"
    },
    {
      "id": "egypt_nt",
      "name": "مصر",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      },
      "flag": "🇪🇬"
    },
    {
      "id": "saudi_arabia",
      "name": "السعودية",
      "colors": {
        "primary": "#0B5D2E",
        "secondary": "#FFFFFF"
      },
      "flag": "🇸🇦"
    },
    {
      "id": "australia",
      "name": "أستراليا",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      },
      "flag": "🇦🇺"
    },
    {
      "id": "canada",
      "name": "كندا",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      },
      "flag": "🇨🇦"
    },
    {
      "id": "switzerland",
      "name": "سويسرا",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      },
      "flag": "🇨🇭"
    },
    {
      "id": "denmark",
      "name": "الدنمارك",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      },
      "flag": "🇩🇰"
    },
    {
      "id": "poland",
      "name": "بولندا",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      },
      "flag": "🇵🇱"
    },
    {
      "id": "serbia",
      "name": "صربيا",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      },
      "flag": "🇷🇸"
    },
    {
      "id": "ecuador",
      "name": "الإكوادور",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      },
      "flag": "🇪🇨"
    },
    {
      "id": "colombia",
      "name": "كولومبيا",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      },
      "flag": "🇨🇴"
    },
    {
      "id": "tunisia",
      "name": "تونس",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      },
      "flag": "🇹🇳"
    },
    {
      "id": "qatar",
      "name": "قطر",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      },
      "flag": "🇶🇦"
    }
  ],
  "euro": [
    {
      "id": "germany",
      "name": "ألمانيا",
      "colors": {
        "primary": "#1C1C1C",
        "secondary": "#DD0000"
      },
      "flag": "🇩🇪"
    },
    {
      "id": "france",
      "name": "فرنسا",
      "colors": {
        "primary": "#0055A4",
        "secondary": "#EF4135"
      },
      "flag": "🇫🇷"
    },
    {
      "id": "england",
      "name": "إنجلترا",
      "colors": {
        "primary": "#FFFFFF",
        "secondary": "#CE1124"
      },
      "flag": "🏴󠁧󠁢󠁥󠁮󠁧󠁿"
    },
    {
      "id": "spain",
      "name": "إسبانيا",
      "colors": {
        "primary": "#C60B1E",
        "secondary": "#FFC400"
      },
      "flag": "🇪🇸"
    },
    {
      "id": "italy",
      "name": "إيطاليا",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      },
      "flag": "🇮🇹"
    },
    {
      "id": "portugal",
      "name": "البرتغال",
      "colors": {
        "primary": "#046A38",
        "secondary": "#DA020E"
      },
      "flag": "🇵🇹"
    },
    {
      "id": "netherlands",
      "name": "هولندا",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      },
      "flag": "🇳🇱"
    },
    {
      "id": "belgium",
      "name": "بلجيكا",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      },
      "flag": "🇧🇪"
    },
    {
      "id": "croatia",
      "name": "كرواتيا",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      },
      "flag": "🇭🇷"
    },
    {
      "id": "denmark",
      "name": "الدنمارك",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      },
      "flag": "🇩🇰"
    },
    {
      "id": "switzerland",
      "name": "سويسرا",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      },
      "flag": "🇨🇭"
    },
    {
      "id": "poland",
      "name": "بولندا",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      },
      "flag": "🇵🇱"
    },
    {
      "id": "austria",
      "name": "النمسا",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      },
      "flag": "🇦🇹"
    },
    {
      "id": "turkey",
      "name": "تركيا",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      },
      "flag": "🇹🇷"
    },
    {
      "id": "ukraine",
      "name": "أوكرانيا",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      },
      "flag": "🇺🇦"
    },
    {
      "id": "serbia",
      "name": "صربيا",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      },
      "flag": "🇷🇸"
    },
    {
      "id": "wales",
      "name": "ويلز",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      },
      "flag": "🏴󠁧󠁢󠁷󠁬󠁳󠁿"
    },
    {
      "id": "scotland",
      "name": "اسكتلندا",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      },
      "flag": "🏴󠁧󠁢󠁳󠁣󠁴󠁿"
    },
    {
      "id": "czech",
      "name": "التشيك",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      },
      "flag": "🇨🇿"
    },
    {
      "id": "hungary",
      "name": "المجر",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      },
      "flag": "🇭🇺"
    },
    {
      "id": "romania",
      "name": "رومانيا",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      },
      "flag": "🇷🇴"
    },
    {
      "id": "slovakia",
      "name": "سلوفاكيا",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      },
      "flag": "🇸🇰"
    },
    {
      "id": "albania",
      "name": "ألبانيا",
      "colors": {
        "primary": "#3A5F8A",
        "secondary": "#16324A"
      },
      "flag": "🇦🇱"
    },
    {
      "id": "georgia",
      "name": "جورجيا",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      },
      "flag": "🇬🇪"
    }
  ],
  "champions": [
    {
      "id": "real_madrid",
      "name": "ريال مدريد",
      "colors": {
        "primary": "#FFFFFF",
        "secondary": "#FEBE10"
      }
    },
    {
      "id": "man_city",
      "name": "مانشستر سيتي",
      "colors": {
        "primary": "#6CABDD",
        "secondary": "#1C2C5B"
      }
    },
    {
      "id": "bayern",
      "name": "بايرن ميونخ",
      "colors": {
        "primary": "#DC052D",
        "secondary": "#0066B2"
      }
    },
    {
      "id": "psg",
      "name": "باريس سان جيرمان",
      "colors": {
        "primary": "#004170",
        "secondary": "#DA291C"
      }
    },
    {
      "id": "liverpool",
      "name": "ليفربول",
      "colors": {
        "primary": "#C8102E",
        "secondary": "#00B2A9"
      }
    },
    {
      "id": "barcelona",
      "name": "برشلونة",
      "colors": {
        "primary": "#A50044",
        "secondary": "#004D98"
      }
    },
    {
      "id": "inter_milan",
      "name": "إنتر ميلان",
      "colors": {
        "primary": "#0068A8",
        "secondary": "#000000"
      }
    },
    {
      "id": "arsenal",
      "name": "أرسنال",
      "colors": {
        "primary": "#EF0107",
        "secondary": "#063672"
      }
    },
    {
      "id": "atletico_madrid",
      "name": "أتلتيكو مدريد",
      "colors": {
        "primary": "#CB3524",
        "secondary": "#272E61"
      }
    },
    {
      "id": "dortmund",
      "name": "بوروسيا دورتموند",
      "colors": {
        "primary": "#FDE100",
        "secondary": "#1C1C1C"
      }
    },
    {
      "id": "juventus",
      "name": "يوفنتوس",
      "colors": {
        "primary": "#000000",
        "secondary": "#FFFFFF"
      }
    },
    {
      "id": "ac_milan",
      "name": "إيه سي ميلان",
      "colors": {
        "primary": "#FB090B",
        "secondary": "#000000"
      }
    },
    {
      "id": "chelsea",
      "name": "تشيلسي",
      "colors": {
        "primary": "#034694",
        "secondary": "#DBA111"
      }
    },
    {
      "id": "napoli",
      "name": "نابولي",
      "colors": {
        "primary": "#12A0D7",
        "secondary": "#003C71"
      }
    },
    {
      "id": "porto",
      "name": "بورتو",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      }
    },
    {
      "id": "benfica",
      "name": "بنفيكا",
      "colors": {
        "primary": "#3A5F8A",
        "secondary": "#16324A"
      }
    },
    {
      "id": "leipzig",
      "name": "آر بي لايبزيج",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "ajax",
      "name": "أياكس",
      "colors": {
        "primary": "#D2122E",
        "secondary": "#FFFFFF"
      }
    },
    {
      "id": "sevilla",
      "name": "إشبيلية",
      "colors": {
        "primary": "#3A5F8A",
        "secondary": "#16324A"
      }
    },
    {
      "id": "leverkusen",
      "name": "باير ليفركوزن",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "man_utd",
      "name": "مانشستر يونايتد",
      "colors": {
        "primary": "#DA291C",
        "secondary": "#FBE122"
      }
    },
    {
      "id": "spurs",
      "name": "توتنهام هوتسبير",
      "colors": {
        "primary": "#132257",
        "secondary": "#FFFFFF"
      }
    },
    {
      "id": "shakhtar",
      "name": "شاختار دونيتسك",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "celtic",
      "name": "سلتيك",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "salzburg",
      "name": "ريد بول سالزبورج",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "psv",
      "name": "بي إس في آيندهوفن",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      }
    },
    {
      "id": "lille",
      "name": "ليل",
      "colors": {
        "primary": "#3A5F8A",
        "secondary": "#16324A"
      }
    },
    {
      "id": "monaco",
      "name": "موناكو",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      }
    },
    {
      "id": "feyenoord",
      "name": "فينورد",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "union_berlin",
      "name": "يونيون برلين",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "young_boys",
      "name": "يونج بويز",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "copenhagen",
      "name": "كوبنهاجن",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    }
  ],
  "europa": [
    {
      "id": "roma",
      "name": "روما",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "west_ham",
      "name": "وست هام يونايتد",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "sevilla2",
      "name": "إشبيلية",
      "colors": {
        "primary": "#0B7A4B",
        "secondary": "#053D26"
      }
    },
    {
      "id": "villarreal",
      "name": "فياريال",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      }
    },
    {
      "id": "sporting_cp",
      "name": "سبورتينج لشبونة",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "real_sociedad",
      "name": "ريال سوسييداد",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      }
    },
    {
      "id": "rangers",
      "name": "رينجرز",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "fenerbahce",
      "name": "فنربخشة",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    },
    {
      "id": "galatasaray",
      "name": "جالطة سراي",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "braga",
      "name": "براجا",
      "colors": {
        "primary": "#0A6E6E",
        "secondary": "#053A3A"
      }
    },
    {
      "id": "freiburg",
      "name": "فرايبورج",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "union_sg",
      "name": "يونيون سان جيلواز",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "slavia_prague",
      "name": "سلافيا براج",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      }
    },
    {
      "id": "ferencvaros",
      "name": "فيرنتسفاروش",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "lask",
      "name": "لاسك لينز",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      }
    },
    {
      "id": "toulouse",
      "name": "تولوز",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "rennes",
      "name": "رين",
      "colors": {
        "primary": "#8A3A0A",
        "secondary": "#4A1E05"
      }
    },
    {
      "id": "lazio",
      "name": "لاتسيو",
      "colors": {
        "primary": "#F5A623",
        "secondary": "#8A5A00"
      }
    },
    {
      "id": "atalanta",
      "name": "أتالانتا",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "marseille",
      "name": "مارسيليا",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "sturm_graz",
      "name": "شتورم جراتس",
      "colors": {
        "primary": "#1B5FAA",
        "secondary": "#0A2F5C"
      }
    },
    {
      "id": "molde",
      "name": "مولده",
      "colors": {
        "primary": "#1E4620",
        "secondary": "#0A2A0A"
      }
    },
    {
      "id": "qarabag",
      "name": "كاراباج",
      "colors": {
        "primary": "#2C7A7B",
        "secondary": "#164141"
      }
    },
    {
      "id": "sparta_prague",
      "name": "سبارتا براج",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "nice",
      "name": "نيس",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      }
    },
    {
      "id": "maccabi_haifa",
      "name": "مكابي حيفا",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "panathinaikos",
      "name": "بانأثينايكوس",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "aris",
      "name": "أريس",
      "colors": {
        "primary": "#0A6E6E",
        "secondary": "#053A3A"
      }
    },
    {
      "id": "zorya",
      "name": "زوريا لوهانسك",
      "colors": {
        "primary": "#B3141E",
        "secondary": "#5C0A0F"
      }
    },
    {
      "id": "backa_topola",
      "name": "باتشكا توبولا",
      "colors": {
        "primary": "#5B2C82",
        "secondary": "#2E1345"
      }
    },
    {
      "id": "servette",
      "name": "سيرفيت",
      "colors": {
        "primary": "#4A4A9E",
        "secondary": "#25254F"
      }
    },
    {
      "id": "hacken",
      "name": "بي كيه 08 هاكن",
      "colors": {
        "primary": "#B0192A",
        "secondary": "#3A0A0A"
      }
    }
  ]
};

/* Look up the full team roster for a league or cup id (empty for custom). */
function teamsFor(catalogId) {
  return TEAMS[catalogId] || [];
}
/* Look up a single team by its catalog + team id. */
function findTeam(catalogId, teamId) {
  return teamsFor(catalogId).find(t => t.id === teamId) || null;
}


/* Level thresholds (XP required to reach level N) */
function xpForLevel(level) { return Math.round(100 * Math.pow(level, 1.55)); }

/* Achievement catalogue */
/* A rough FIFA-style overall rating derived from career stats — purely a
   fun display number, not used anywhere else in the app. */
function computePlayerCardRating(p) {
  const c = p.career;
  const winRate = c.matchesPlayed ? c.wins / c.matchesPlayed : 0;
  const goalsPerMatch = c.matchesPlayed ? c.goals / c.matchesPlayed : 0;
  const ovr = 50 + winRate * 25 + Math.min(goalsPerMatch, 3) * 6 + Math.min(p.level, 30) * 0.5 + c.achievements.length * 1.2;
  return Math.max(45, Math.min(99, Math.round(ovr)));
}

/* Performance curve — a player's win rate and goals across their completed
   tournaments in chronological order, so a "منحنى أداء" (performance curve)
   can be charted instead of only ever showing career totals. Nothing here
   is stored; it's recomputed from match history every time it's requested. */
function computePlayerPerformanceTimeline(playerId) {
  const db = loadDB();
  const completed = db.tournaments
    .filter(t => t.status === "completed" && t.playerIds.includes(playerId) && t.completedAt)
    .sort((a, b) => a.completedAt - b.completedAt);
  return completed.map(t => {
    let goals = 0, matchesPlayed = 0, wins = 0;
    t.matches.forEach(m => {
      if (!m.played) return;
      if (m.homeId === playerId) {
        goals += (m.homeGoals || 0); matchesPlayed++;
        if ((m.homeGoals || 0) > (m.awayGoals || 0)) wins++;
      } else if (m.awayId === playerId) {
        goals += (m.awayGoals || 0); matchesPlayed++;
        if ((m.awayGoals || 0) > (m.homeGoals || 0)) wins++;
      }
    });
    const winRate = matchesPlayed ? Math.round((wins / matchesPlayed) * 100) : 0;
    return { name: t.name, date: t.completedAt, goals, matchesPlayed, wins, winRate };
  });
}

/* Everything shown on a player's "museum" page: trophies won, special
   tournament awards won, achievement progress, and a fun card rating. */
function computePlayerMuseum(playerId) {
  const p = getPlayer(playerId);
  if (!p) return null;
  const db = loadDB();
  const completed = db.tournaments.filter(t => t.status === "completed" && t.awards);

  const trophies = completed
    .filter(t => t.awards.champion === playerId)
    .map(t => ({ id: t.id, name: t.name, logo: t.logo, date: t.completedAt, leagueId: t.leagueId, type: t.type }))
    .sort((a, b) => b.date - a.date);

  const AWARD_DEFS = [
    { key: "topScorer",    label: "هداف البطولة", icon: "⚽" },
    { key: "bestDefense",  label: "أفضل دفاع",    icon: "🛡" },
    { key: "bestGK",       label: "أفضل حارس",    icon: "🧤" },
    { key: "fiveStarKing", label: "ملك الخماسيات", icon: "🌟" },
  ];
  const awards = [];
  completed.forEach(t => {
    AWARD_DEFS.forEach(def => {
      if (t.awards[def.key] === playerId) {
        awards.push({ label: def.label, icon: def.icon, tournament: t.name, date: t.completedAt });
      }
    });
  });
  awards.sort((a, b) => b.date - a.date);

  const achievements = ACHIEVEMENTS.map(a => ({
    id: a.id, name: a.name, desc: a.desc, icon: a.icon,
    unlocked: p.career.achievements.includes(a.id),
  }));

  return { player: p, trophies, awards, achievements, rating: computePlayerCardRating(p) };
}

const STAT_ICONS = {
  "💯": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8 9v6M8 9a1.5 1.5 0 0 1 3 0v6a1.5 1.5 0 0 1-3 0"/><path d="M13.5 9a1.5 1.5 0 0 1 3 0v6a1.5 1.5 0 0 1-3 0V9Z"/></svg></span>`,
  "🧱": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 10h18M3 16h18M8 4v6M14 10v6M8 16v4"/></svg></span>`,
  "💎": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M6 3h12l4 6-10 12L2 9Z"/><path d="M2 9h20M9 3 7 9l5 12M15 3l2 6-5 12"/></svg></span>`,
  "⚽": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10Z"/><path d="M12 7V4M16 10l3-1M15.5 14.5l2 2.5M8.5 14.5l-2 2.5M8 10l-3-1"/></svg></span>`,
  "🥅": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h18l-3 4H6Z"/><path d="M6 9v10M18 9v10M6 12h12M6 15h12M6 18h12"/></svg></span>`,
  "🧤": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 11V4.5a1.5 1.5 0 0 1 3 0V10M11 10V3.5a1.5 1.5 0 0 1 3 0V10M14 10V4.5a1.5 1.5 0 0 1 3 0V12"/><path d="M17 9.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-2a6 6 0 0 1-6-6v-3l-1-2.5a1.3 1.3 0 0 1 2.3-1.2L8 11"/></svg></span>`,
  "✅": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9 18 20 6"/></svg></span>`,
  "🤝": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 11l4-3 4 2 3-2 2 1.5"/><path d="M9 10l4 4-1.5 1.5a1.4 1.4 0 0 1-2-2"/><path d="M11.5 12.5 13 14a1.4 1.4 0 0 0 2-2l-.3-.3"/><path d="M13.5 14 15 15.3a1.3 1.3 0 0 0 1.8-1.8"/><path d="M15 8l3 2-4 5"/><path d="M22 11l-4-3"/></svg></span>`,
  "❌": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></span>`,
  "💥": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2l2 6 6-2-4 5 4 5-6-2-2 6-2-6-6 2 4-5-4-5 6 2Z"/></svg></span>`,
  "🎯": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/></svg></span>`,
  "🛡": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3 20 6v6c0 5-3.5 7.8-8 9-4.5-1.2-8-4-8-9V6Z"/></svg></span>`,
  "🎩": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18h16"/><path d="M6 18l1-8h10l1 8"/><rect x="8" y="4" width="8" height="6" rx="1"/></svg></span>`,
  "🌟": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 3l2.5 6.2L21 10l-5 4.3L17.5 21 12 17.3 6.5 21 8 14.3 3 10l6.5-.8Z"/></svg></span>`,
  "🔥": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c1 4-4 5-4 9a4 4 0 0 0 8 0c0-1.5-1-2.5-1-2.5s2.5 1 2.5 4.5a7 7 0 0 1-14 0C3.5 8 8 6 12 2Z"/></svg></span>`,
  "🏅": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M9 3 5 9l3 3-3 3 4 6"/><path d="M15 3l4 6-3 3 3 3-4 6"/><circle cx="12" cy="14" r="5"/></svg></span>`,
  "👥": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 8.2a3.2 3.2 0 1 1 3.2 3.3"/><path d="M15.5 14.2A6.5 6.5 0 0 1 21.5 20"/></svg></span>`,
  "🏆": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M8 4h8v6a4 4 0 0 1-8 0V4Z"/><path d="M8 5H5a1 1 0 0 0-1 1v1a3 3 0 0 0 3 3"/><path d="M16 5h3a1 1 0 0 1 1 1v1a3 3 0 0 1-3 3"/><path d="M12 14v3"/><path d="M9 20h6"/><path d="M10 17h4v3h-4z"/></svg></span>`,
  "▶": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M8 5.5v13l11-6.5Z"/></svg></span>`,
  "📅": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg></span>`,
  "📈": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg></span>`,
  "🎢": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 18c2-6 4 6 6 0s4-6 6 0 4-6 6 0"/></svg></span>`,
  "🎁": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="9" width="16" height="11" rx="1"/><path d="M4 13h16"/><path d="M12 9v11"/><path d="M12 9C9 9 8 7 8 6a2 2 0 0 1 4 0 2 2 0 0 1 4 0c0 1-1 3-4 3Z"/></svg></span>`,
  "🧠": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-1 5.8A3.5 3.5 0 0 0 8 18a3 3 0 0 0 4-1"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 1 5.8A3.5 3.5 0 0 1 16 18a3 3 0 0 1-4-1V6a2 2 0 0 0-3-1.7"/></svg></span>`,
  "🏁": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3v18"/><path d="M5 4h6l-1 3 1 3H5"/><path d="M11 4h6l-1 3 1 3h-6"/></svg></span>`,
  "📋": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="1.5"/><rect x="8.5" y="2.5" width="7" height="3" rx="1"/><path d="M8 11h8M8 15h8M8 19h5"/></svg></span>`,
  "👑": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 8l4 3 5-6 5 6 4-3-2 11H5Z"/></svg></span>`,
  "⭐": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 3l2.5 6.2L21 10l-5 4.3L17.5 21 12 17.3 6.5 21 8 14.3 3 10l6.5-.8Z"/></svg></span>`,
  "📊": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 19V9M10 19V5M16 19v-7M4 19h16"/></svg></span>`,
  "⚔": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l7 7M3 3l1 4-4-1Z"/><path d="M10 10 3 17l1 4 4-1 7-7"/><path d="M21 3l-7 7M21 3l-1 4 4-1Z"/><path d="M14 10l7 7-1 4-4-1-7-7"/></svg></span>`,
  "🎆": `<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 3v4M12 3l-2 3M12 3l2 3"/><path d="M5 9l3 2M5 9l1-3M5 9l-3 1"/><path d="M19 9l-3 2M19 9l-1-3M19 9l3 1"/><path d="M12 12l-4 9M12 12l4 9M12 12v9"/></svg></span>`,
};

const ACHIEVEMENTS = [
  { id: "first_title",   name: "أول بطولة",        desc: "فز ببطولتك الأولى",              icon: STAT_ICONS["🏆"], check: p => p.career.tournamentsWon >= 1 },
  { id: "hattrick_king", name: "ملك الثلاثيات",     desc: "سجل هاتريك في مباراة واحدة",      icon: STAT_ICONS["🎩"], check: p => p.career.hattricks >= 1 },
  { id: "five_star",     name: "ملك الخماسيات",     desc: "سجل 5 أهداف في مباراة واحدة",     icon: STAT_ICONS["🌟"], check: p => p.career.fiveStars >= 1 },
  { id: "century",       name: "المئوية",           desc: "سجل 100 هدف في مسيرتك",           icon: STAT_ICONS["💯"], check: p => p.career.goals >= 100 },
  { id: "wall",          name: "الجدار",            desc: "حقق 20 شباك نظيفة",               icon: STAT_ICONS["🧱"], check: p => p.career.cleanSheets >= 20 },
  { id: "unstoppable",   name: "لا يُقهر",          desc: "فز في 10 مباريات متتالية",        icon: STAT_ICONS["🔥"], check: p => p.career.bestWinStreak >= 10 },
  { id: "veteran",       name: "المخضرم",           desc: "العب 100 مباراة",                 icon: STAT_ICONS["🏅"], check: p => p.career.matchesPlayed >= 100 },
  { id: "legend",        name: "أسطورة",            desc: "فز بـ 5 بطولات",                  icon: STAT_ICONS["👑"], check: p => p.career.tournamentsWon >= 5 },
  { id: "goal_machine",  name: "آلة الأهداف",       desc: "معدل هدف واحد لكل مباراة على الأقل", icon: STAT_ICONS["⚽"], check: p => p.career.matchesPlayed >= 10 && (p.career.goals / Math.max(1, p.career.matchesPlayed)) >= 1 },
  { id: "level_10",      name: "نجم صاعد",          desc: "وصل للمستوى 10",                  icon: STAT_ICONS["📈"], check: p => p.level >= 10 },
  { id: "level_25",      name: "نخبة",              desc: "وصل للمستوى 25",                  icon: STAT_ICONS["💎"], check: p => p.level >= 25 },
];

/* ---------------------------------------------------------------------------
   Storage
--------------------------------------------------------------------------- */
function emptyDB() {
  return {
    players: [],
    tournaments: [],
    seasons: [],
    settings: { theme: "dark", sound: true, effects: true },
    notifications: [],
    createdAt: Date.now(),
  };
}

let _db = null;

function normalizeDB(data) {
  const source = data && typeof data === "object" && !Array.isArray(data) ? data : {};
  const asArray = value => {
    if (Array.isArray(value)) return value;
    if (value && typeof value === "object") {
      return Object.keys(value).filter(key => /^(0|[1-9]\d*)$/.test(key))
        .sort((a,b) => Number(a)-Number(b)).map(key => value[key]);
    }
    return [];
  };
  return {
    ...emptyDB(), ...source,
    players: asArray(source.players),
    tournaments: asArray(source.tournaments),
    seasons: asArray(source.seasons),
    notifications: asArray(source.notifications),
    settings: { theme: "dark", sound: true, effects: true, ...(source.settings && typeof source.settings === "object" ? source.settings : {}) },
    createdAt: source.createdAt || Date.now(),
  };
}
function loadDB() {
  if (_db) { _db = normalizeDB(_db); return _db; }
  try {
    const raw = localStorage.getItem(DB_KEY);
    _db = normalizeDB(raw ? JSON.parse(raw) : emptyDB());
  } catch (e) {
    console.error("DB load failed, resetting.", e);
    _db = emptyDB();
  }
  return _db;
}

function saveDB() {
  if (!_db) return;
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(_db));
  } catch (err) {
    console.error("Save failed:", err);
    if (typeof window !== "undefined" && window.EFTM_UI && window.EFTM_UI.toast) {
      window.EFTM_UI.toast("مساحة التخزين ممتلئة — احفظ نسخة احتياطية وامسح بيانات قديمة", "⚠️");
    }
  }
  pushRemoteDB(); // no-op if remote sync isn't configured
  pushSharedTournament(); // publish only organizer-owned group tournament data
}

/* ---------------------------------------------------------------------------
   OPTIONAL: Shared live sync via Firebase Realtime Database.
   Disabled by default (pure offline/local mode) unless initRemoteSync() is
   called with a real Firebase config. When enabled, every saveDB() also
   pushes the whole DB blob to Firebase, and every visitor listening on the
   same database sees updates live — this is what makes tournaments shared
   across friends instead of stuck on one device.
--------------------------------------------------------------------------- */
const _remoteSync = {
  enabled:false, ref:null, justSavedLocally:false, onRemoteChange:null,
  baseJSON:null, pendingRemote:null, pendingLocal:null, offFn:null, writing:false, dirty:false,
};
let _sharedGroup = { code:null, ref:null, offFn:null, latest:null, writing:false };
function stableJSON(value) {
  if (Array.isArray(value)) return "[" + value.map(stableJSON).join(",") + "]";
  if (value && typeof value === "object") return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + stableJSON(value[key])).join(",") + "}";
  return JSON.stringify(value);
}
function hasUserData(data) {
  return !!(data && ((data.players && data.players.length) || (data.tournaments && data.tournaments.length) || (data.seasons && data.seasons.length)));
}
function pushRemoteDB() {
  if (!_remoteSync.enabled || !_remoteSync.ref || _remoteSync.baseJSON === null) return;
  if (_remoteSync.writing) { _remoteSync.dirty = true; return; }
  _remoteSync.writing = true;
  const localSnapshot = normalizeDB(JSON.parse(JSON.stringify(_db)));
  const expected = _remoteSync.baseJSON;
  _remoteSync.justSavedLocally = true;
  _remoteSync.ref.transaction(current => {
    if (stableJSON(current || null) !== expected) return;
    return localSnapshot;
  }, (error, committed, snapshot) => {
    _remoteSync.justSavedLocally = false;
    _remoteSync.writing = false;
    if (error) { console.error("Remote save failed:", error); notifyCloudStatus("error"); return; }
    if (!committed) {
      _remoteSync.dirty = false;
      _remoteSync.pendingRemote = normalizeDB(snapshot && snapshot.val());
      _remoteSync.pendingLocal = normalizeDB(JSON.parse(JSON.stringify(_db)));
      _remoteSync.enabled = false;
      notifyCloudStatus("conflict");
      return;
    }
    _remoteSync.baseJSON = stableJSON(snapshot.val());
    if (_remoteSync.dirty) { _remoteSync.dirty = false; pushRemoteDB(); }
  }, false);
}

/* initRemoteSync(firebaseConfig, onReady, onRemoteChange)
   - firebaseConfig: the config object from Firebase console
   - onReady: called once, after the first remote read completes
   - onRemoteChange: called every time a genuinely new remote update arrives
     (i.e. made by someone else, not an echo of our own last write) */
function initRemoteSync(firebaseConfig, onReady, onRemoteChange) {
  try {
    firebase.initializeApp(firebaseConfig);
    _remoteSync.ref = firebase.database().ref("eftm_shared_db");
    _remoteSync.onRemoteChange = onRemoteChange;

    _remoteSync.ref.once("value").then(snap => {
      const remote = snap.val();
      if (remote) {
        _db = remote;
        if (!_db.settings) _db.settings = { theme: "dark", sound: true, effects: true };
        if (!_db.seasons) _db.seasons = [];
        if (!_db.notifications) _db.notifications = [];
      } else {
        _db = loadDB(); // nothing on the server yet — seed it with local/empty state
        _remoteSync.ref.set(_db);
      }
      _remoteSync.enabled = true;
      onReady();

      _remoteSync.ref.on("value", snap2 => {
        const data = snap2.val();
        if (!data) return;
        _db = data;
        localStorage.setItem(DB_KEY, JSON.stringify(_db));
        if (!_remoteSync.justSavedLocally && _remoteSync.onRemoteChange) {
          _remoteSync.onRemoteChange();
        }
      });
    }).catch(err => {
      console.error("Firebase initial read failed:", err);
      onReady(); // fall back to local-only mode so the app still opens
    });
  } catch (err) {
    console.error("Firebase init failed:", err);
    onReady();
  }
}

/* ---------------------------------------------------------------------------
   Cloud sync (accounts) — Google sign-in + per-account real-time sync via
   Firebase Realtime Database. Fully optional and inert with no config saved:
   the app behaves exactly as before (local-only). Reuses the _remoteSync
   object and pushRemoteDB()/saveDB() plumbing above — once _remoteSync.ref
   points at a per-account path, every existing saveDB() call in the app
   (already called after every single data change, everywhere) automatically
   pushes to the cloud with no changes needed anywhere else.
--------------------------------------------------------------------------- */
const FIREBASE_CONFIG_KEY = "eftm_firebase_config";
const DEFAULT_FIREBASE_CONFIG = Object.freeze({
  apiKey: "AIzaSyDUvIJi2xWrNnzNBirItA8M0sFM__qpXPo",
  authDomain: "efootball-masters-by-tacliz.firebaseapp.com",
  databaseURL: "https://efootball-masters-by-tacliz-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "efootball-masters-by-tacliz",
  storageBucket: "efootball-masters-by-tacliz.firebasestorage.app",
  messagingSenderId: "313363172541",
  appId: "1:313363172541:web:0dc5460b406676ad2f7bd4",
  measurementId: "G-7LNZ7RXCMV"
});
const _cloud = { user: null, statusListener: null };

function getFirebaseConfig() {
  try {
    const raw = localStorage.getItem(FIREBASE_CONFIG_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    // Never let an old device-local config silently point this build at another Firebase project.
    return saved && saved.projectId === DEFAULT_FIREBASE_CONFIG.projectId
      ? { ...DEFAULT_FIREBASE_CONFIG, ...saved }
      : { ...DEFAULT_FIREBASE_CONFIG };
  } catch (e) { return { ...DEFAULT_FIREBASE_CONFIG }; }
}
function setFirebaseConfig(configObj) {
  localStorage.setItem(FIREBASE_CONFIG_KEY, JSON.stringify(configObj));
}
function clearFirebaseConfig() {
  localStorage.removeItem(FIREBASE_CONFIG_KEY);
}

function _loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
    const s = document.createElement("script");
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("تعذر تحميل مكتبة المزامنة — تحقق من الاتصال بالإنترنت"));
    document.head.appendChild(s);
  });
}

let _cloudAppInited = false;
async function _ensureFirebaseApp() {
  const config = getFirebaseConfig();
  if (!config) throw new Error("no-config");
  await _loadScriptOnce("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
  await _loadScriptOnce("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js");
  await _loadScriptOnce("https://www.gstatic.com/firebasejs/10.14.1/firebase-database-compat.js");
  if (!_cloudAppInited) {
    firebase.initializeApp(config);
    _cloudAppInited = true;
  }
}

function notifyCloudStatus(status) {
  if (_cloud.statusListener) { try { _cloud.statusListener(status); } catch (e) {} }
}
function onCloudStatusChange(fn) { _cloud.statusListener = fn; }
function getCloudUser() { return _cloud.user; }

async function signInWithGoogle() {
  await _ensureFirebaseApp();
  const provider = new firebase.auth.GoogleAuthProvider();
  const result = await firebase.auth().signInWithPopup(provider);
  return result.user;
}

async function signOutCloud() {
  detachSharedGroup();
  try {
    if (window.firebase && firebase.auth) await firebase.auth().signOut();
  } catch (e) { /* ignore */ }
  if (_remoteSync.ref && _remoteSync.offFn) { try { _remoteSync.offFn(); } catch (e) {} }
  _remoteSync.enabled = false;
  _remoteSync.ref = null;
  _cloud.user = null;
  notifyCloudStatus("signed-out");
}

function _attachAccountListener() {
  if (!_remoteSync.ref) return;
  if (_remoteSync.offFn) { try { _remoteSync.offFn(); } catch (e) {} }
  const handler = snap => {
    const raw = snap.val();
    if (!raw) return;
    const remote = normalizeDB(raw), remoteJSON = stableJSON(remote);
    if (_remoteSync.justSavedLocally) { _remoteSync.baseJSON = remoteJSON; return; }
    if (_remoteSync.baseJSON !== null && stableJSON(_db) !== _remoteSync.baseJSON && remoteJSON !== _remoteSync.baseJSON) {
      _remoteSync.pendingRemote = remote;
      _remoteSync.pendingLocal = normalizeDB(JSON.parse(JSON.stringify(_db)));
      _remoteSync.enabled = false;
      notifyCloudStatus("conflict");
      return;
    }
    _db = remote;
    _remoteSync.baseJSON = remoteJSON;
    if(_sharedGroup.latest)mergeSharedGroupIntoDB(_sharedGroup.latest);
    localStorage.setItem(DB_KEY, JSON.stringify(_db));
    notifyCloudStatus("synced");
    if (typeof renderRoute === "function") renderRoute();
  };
  _remoteSync.ref.on("value", handler);
  _remoteSync.offFn = () => _remoteSync.ref.off("value", handler);
}
function _startAccountSync(uid) {
  _remoteSync.ref = firebase.database().ref("eftm_users/" + uid + "/db");
  _remoteSync.ref.once("value").then(async snap => {
    const local = normalizeDB(_db || loadDB());
    const rawRemote = snap.val();
    const remote = rawRemote ? normalizeDB(rawRemote) : null;
    if (remote && hasUserData(remote) && hasUserData(local) && stableJSON(remote) !== stableJSON(local)) {
      _remoteSync.pendingRemote = remote;
      _remoteSync.pendingLocal = local;
      _remoteSync.baseJSON = stableJSON(remote);
      _remoteSync.enabled = false;
      _attachAccountListener();
      notifyCloudStatus("conflict");
      return;
    }
    if (remote && hasUserData(remote)) {
      _db = remote;
      localStorage.setItem(DB_KEY, JSON.stringify(_db));
      _remoteSync.baseJSON = stableJSON(remote);
    } else {
      _db = local;
      _remoteSync.baseJSON = stableJSON(rawRemote || null);
      if (hasUserData(local)) {
        // Finish the initial seed before attaching the listener, otherwise the
        // listener could read the old empty value and replace the local copy.
        _remoteSync.justSavedLocally = true;
        await _remoteSync.ref.set(local);
        _remoteSync.baseJSON = stableJSON(local);
        _remoteSync.justSavedLocally = false;
      }
    }
    _remoteSync.enabled = true;
    _attachAccountListener();
    notifyCloudStatus("synced");
    if (typeof renderRoute === "function") renderRoute();
  }).catch(err => {
    _remoteSync.justSavedLocally = false;
    console.error("Cloud sync read/seed failed:", err);
    notifyCloudStatus("error");
  });
}
const GROUP_CODE_ALPHABET="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeGroupCode(){
  const bytes=new Uint8Array(10);
  if(window.crypto?.getRandomValues)window.crypto.getRandomValues(bytes);else for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);
  return Array.from(bytes,b=>GROUP_CODE_ALPHABET[b%GROUP_CODE_ALPHABET.length]).join("");
}
function mergeSharedGroupIntoDB(group){
  if(!group||!group.tournament)return null;
  _db=normalizeDB(_db||{});
  const incomingPlayers=Array.isArray(group.players)?group.players:Object.values(group.players||{});
  const playerMap=new Map(_db.players.map(p=>[p.id,p]));
  incomingPlayers.forEach(p=>{if(p&&p.id)playerMap.set(p.id,p);});
  _db.players=Array.from(playerMap.values());
  const tournament=group.tournament;
  const index=_db.tournaments.findIndex(t=>t.id===tournament.id);
  if(index>=0)_db.tournaments[index]=tournament;else _db.tournaments.push(tournament);
  _db.tournaments.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  return tournament;
}
function detachSharedGroup(){
  if(_sharedGroup.ref&&_sharedGroup.offFn){try{_sharedGroup.ref.off("value",_sharedGroup.offFn);}catch(e){}}
  _sharedGroup={code:null,ref:null,offFn:null,latest:null,writing:false};
}
function attachSharedGroupListener(code){
  detachSharedGroup();
  const ref=firebase.database().ref("eftm_groups/"+code);
  const handler=snap=>{
    const group=snap.val(),user=getCloudUser();
    if(!group||!user)return;
    if(group.ownerUid!==user.uid&&group.members?.[user.uid]!==true)return;
    _sharedGroup.latest=group;
    const tournament=mergeSharedGroupIntoDB(group);
    if(tournament){
      localStorage.setItem(DB_KEY,JSON.stringify(_db));
      if(typeof renderRoute==="function")renderRoute();
    }
  };
  _sharedGroup={code,ref,offFn:handler,latest:null,writing:false};
  ref.on("value",handler);
}
function pushSharedTournament(){
  if(!_sharedGroup.ref||!_db||!_cloud.user||_sharedGroup.writing)return;
  const group=_sharedGroup.latest,user=_cloud.user;
  if(!group||group.ownerUid!==user.uid)return;
  const tournament=_db.tournaments.find(t=>t.id===group.tournamentId&&t.groupCode===_sharedGroup.code);
  if(!tournament||tournament.organizerUid!==user.uid)return;
  const players=_db.players.filter(p=>tournament.playerIds.includes(p.id));
  _sharedGroup.writing=true;
  _sharedGroup.ref.transaction(current=>{
    if(!current||current.ownerUid!==user.uid)return;
    return {...current,tournament:JSON.parse(JSON.stringify(tournament)),players:JSON.parse(JSON.stringify(players)),updatedAt:Date.now()};
  },(error,committed,snapshot)=>{
    _sharedGroup.writing=false;
    if(error)console.error("Shared tournament update failed:",error);
    if(committed&&snapshot)_sharedGroup.latest=snapshot.val();
  },false);
}
async function createTournamentGroup(tournamentId){
  await _ensureFirebaseApp();
  const user=getCloudUser(),t=getTournament(tournamentId);
  if(!user)throw new Error("يجب تسجيل الدخول أولًا.");
  if(!t)throw new Error("البطولة غير موجودة.");
  if(t.organizerUid&&t.organizerUid!==user.uid)throw new Error("إنشاء المجموعة متاح لمنظم البطولة فقط.");
  if(t.groupCode)throw new Error("للبطولة كود مجموعة بالفعل.");
  let code,ref,exists=true;
  for(let attempt=0;attempt<5&&exists;attempt++){
    code=makeGroupCode();ref=firebase.database().ref("eftm_groups/"+code);
    const snap=await ref.once("value");exists=snap.exists();
  }
  if(exists)throw new Error("تعذر إنشاء كود فريد. حاول مرة أخرى.");
  t.organizerUid=user.uid;t.groupCode=code;
  const players=loadDB().players.filter(p=>t.playerIds.includes(p.id));
  const group={ownerUid:user.uid,tournamentId:t.id,members:{[user.uid]:true},tournament:JSON.parse(JSON.stringify(t)),players:JSON.parse(JSON.stringify(players)),createdAt:Date.now(),updatedAt:Date.now()};
  try{
    await ref.set(group);
    await firebase.database().ref("eftm_group_invites/"+code).set({ownerUid:user.uid,tournamentId:t.id,createdAt:Date.now()});
  }catch(error){
    try{await ref.remove();}catch(e){}
    t.groupCode=null;saveDB();throw error;
  }
  saveDB();attachSharedGroupListener(code);
  return {code,tournamentId:t.id};
}
async function joinTournamentGroup(rawCode){
  await _ensureFirebaseApp();
  const user=getCloudUser();
  if(!user)throw new Error("يجب تسجيل الدخول أولًا.");
  const code=String(rawCode||"").trim().toUpperCase();
  if(!/^[A-HJ-NP-Z2-9]{10}$/.test(code))throw new Error("كود المجموعة غير صحيح.");
  const inviteSnap=await firebase.database().ref("eftm_group_invites/"+code).once("value"),invite=inviteSnap.val();
  if(!invite?.ownerUid||!invite?.tournamentId)throw new Error("الكود غير موجود أو انتهت صلاحيته.");
  const ref=firebase.database().ref("eftm_groups/"+code);
  await ref.child("members/"+user.uid).set(true);
  const snap=await ref.once("value"),group=snap.val();
  if(!group||group.ownerUid!==invite.ownerUid||group.tournamentId!==invite.tournamentId||!group.tournament){
    try{await ref.child("members/"+user.uid).remove();}catch(e){}
    throw new Error("بيانات المجموعة غير متطابقة.");
  }
  mergeSharedGroupIntoDB(group);localStorage.setItem(DB_KEY,JSON.stringify(_db));
  attachSharedGroupListener(code);
  return {code,tournament:group.tournament,ownerUid:group.ownerUid,members:Object.keys(group.members||{}).length};
}
function watchTournamentGroup(tournamentId){
  const t=getTournament(tournamentId);
  if(!t?.groupCode)return false;
  if(_sharedGroup.code!==t.groupCode)attachSharedGroupListener(t.groupCode);
  return true;
}
function getTournamentGroupInfo(tournamentId){
  const t=getTournament(tournamentId),user=getCloudUser();
  if(!t?.groupCode)return null;
  const group=_sharedGroup.code===t.groupCode?_sharedGroup.latest:null;
  return {code:t.groupCode,ownerUid:t.organizerUid||group?.ownerUid||null,isOwner:!!user&&user.uid===(t.organizerUid||group?.ownerUid),members:Object.keys(group?.members||{}).length||0};
}
async function leaveTournamentGroup(code){
  const user=getCloudUser();
  if(!user||!code||_sharedGroup.latest?.ownerUid===user.uid)return false;
  await firebase.database().ref("eftm_groups/"+code+"/members/"+user.uid).remove();
  if(_sharedGroup.code===code)detachSharedGroup();
  return true;
}

function resolveCloudConflict(choice) {
  if (!_remoteSync.ref || !_remoteSync.pendingRemote || !_remoteSync.pendingLocal) return false;
  const local = _remoteSync.pendingLocal, remote = _remoteSync.pendingRemote;
  try { localStorage.setItem("eftm_pre_sync_backup_" + Date.now(), JSON.stringify(local)); }
  catch (e) { notifyCloudStatus("error"); return false; }
  if (choice === "cloud") {
    _db = normalizeDB(remote);
    localStorage.setItem(DB_KEY, JSON.stringify(_db));
    _remoteSync.baseJSON = stableJSON(remote);
    _remoteSync.enabled = true;
    _remoteSync.pendingRemote = _remoteSync.pendingLocal = null;
    _attachAccountListener();
    notifyCloudStatus("synced");
    return true;
  }
  if (choice === "device") {
    _db = normalizeDB(local);
    const chosenSnapshot = normalizeDB(JSON.parse(JSON.stringify(_db)));
    _remoteSync.enabled = false;
    localStorage.setItem(DB_KEY, JSON.stringify(_db));
    _remoteSync.ref.transaction(current => {
      if (stableJSON(current || null) !== stableJSON(remote)) return;
      return chosenSnapshot;
    }, (error, committed, snapshot) => {
      if (error) {
        console.error("Cloud conflict resolution failed:", error);
        notifyCloudStatus("error");
        return;
      }
      if (!committed) {
        _remoteSync.pendingRemote = normalizeDB(snapshot && snapshot.val());
        _remoteSync.pendingLocal = normalizeDB(JSON.parse(JSON.stringify(_db)));
        notifyCloudStatus("conflict");
        return;
      }
      _remoteSync.pendingRemote = _remoteSync.pendingLocal = null;
      _remoteSync.baseJSON = stableJSON(snapshot.val());
      _remoteSync.enabled = true;
      _attachAccountListener();
      if (stableJSON(_db) !== _remoteSync.baseJSON) pushRemoteDB();
      notifyCloudStatus("synced");
    }, false);
    return true;
  }
  return false;
}

/* Call once on app start. No-op (stays local-only) unless a Firebase config
   has been saved via setFirebaseConfig() from the settings page. */
async function initCloudSyncIfConfigured() {
  const config = getFirebaseConfig();
  if (!config) { notifyCloudStatus("not-configured"); return; }
  try {
    await _ensureFirebaseApp();
  } catch (e) {
    console.error("Cloud sync init failed:", e);
    notifyCloudStatus("error");
    return;
  }
  notifyCloudStatus("signed-out");
  firebase.auth().onAuthStateChanged(user => {
    _cloud.user = user;
    if (user) {
      notifyCloudStatus("connecting");
      _startAccountSync(user.uid);
    } else {
      if (_remoteSync.offFn) { try { _remoteSync.offFn(); } catch (e) {} }
      _remoteSync.enabled = false;
      _remoteSync.ref = null;
      notifyCloudStatus("signed-out");
    }
  });
}

function uid(prefix) {
  return prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* ---------------------------------------------------------------------------
   Notifications (simple persisted feed + used for on-screen toasts)
--------------------------------------------------------------------------- */
function pushNotification(text, icon) {
  const db = loadDB();
  db.notifications.unshift({ id: uid("ntf"), text, icon: icon || "🔔", time: Date.now(), read: false });
  db.notifications = db.notifications.slice(0, 100);
  saveDB();
  if (typeof window !== "undefined" && window.EFTM_UI && window.EFTM_UI.toast) {
    window.EFTM_UI.toast(text, icon);
  }
}

/* ---------------------------------------------------------------------------
   Players
--------------------------------------------------------------------------- */
function blankCareer() {
  return {
    tournamentsPlayed: 0, tournamentsWon: 0,
    matchesPlayed: 0, wins: 0, draws: 0, losses: 0,
    goals: 0, goalsConceded: 0, cleanSheets: 0,
    hattricks: 0, fiveStars: 0,
    biggestWin: null, // {score:"5-0", opponent, date}
    currentWinStreak: 0, bestWinStreak: 0,
    currentUnbeatenStreak: 0, bestUnbeatenStreak: 0,
    bonusCount: 0,
    achievements: [],
  };
}

function createPlayer({ name, team, avatar, teamCatalog, teamId }) {
  const db = loadDB();
  const player = {
    id: uid("plr"),
    name: name.trim(),
    team: (team || "").trim(),
    teamCatalog: teamCatalog || null,
    teamId: teamId || null,
    avatar: avatar || "👤",
    level: 1,
    xp: 0,
    career: blankCareer(),
    createdAt: Date.now(),
  };
  db.players.push(player);
  saveDB();
  return player;
}

function getPlayer(id) {
  return loadDB().players.find(p => p.id === id);
}

function allPlayers() {
  return loadDB().players.filter(player => !player.archivedAt && player.status !== "archived")
    .slice().sort((a, b) => a.name.localeCompare(b.name, "ar"));
}
function archivePlayer(id) {
  const player = loadDB().players.find(p => p.id === id);
  if (!player || player.archivedAt || player.status === "archived") return false;
  player.status = "archived";
  player.archivedAt = Date.now();
  // Keep all tournament rosters and match records intact so standings and points remain unchanged.
  saveDB();
  pushNotification("تمت أرشفة اللاعب: " + player.name, "📦");
  return true;
}
function deletePlayer(id) { return archivePlayer(id); }

/* Returns the list of tournaments (any status) a player currently appears
   in — used to warn before deleting a player who has match history. */
function tournamentsInvolvingPlayer(id) {
  return loadDB().tournaments.filter(t => t.playerIds.includes(id));
}

function addXP(player, amount) {
  player.xp += amount;
  let leveled = false;
  while (player.xp >= xpForLevel(player.level)) {
    player.xp -= xpForLevel(player.level);
    player.level += 1;
    leveled = true;
  }
  if (leveled) pushNotification(`${player.name} وصل إلى المستوى ${player.level}!`, "📈");
  return leveled;
}

function checkAchievements(player) {
  const unlocked = [];
  ACHIEVEMENTS.forEach(a => {
    if (!player.career.achievements.includes(a.id) && a.check(player)) {
      player.career.achievements.push(a.id);
      unlocked.push(a);
      pushNotification(`إنجاز جديد: ${a.name}`, "🏅");
      addXP(player, 50);
    }
  });
  return unlocked;
}

/* ---------------------------------------------------------------------------
   Fixture generation (round robin — single or double leg)
--------------------------------------------------------------------------- */
function generateRoundRobin(playerIds, doubleLeg) {
  let ids = playerIds.slice();
  let bye = null;
  if (ids.length % 2 !== 0) { bye = "__BYE__"; ids.push(bye); }
  const n = ids.length;
  const rounds = n - 1;
  const half = n / 2;
  let arr = ids.slice();
  const matches = [];
  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < half; i++) {
      const home = arr[i];
      const away = arr[n - 1 - i];
      if (home !== bye && away !== bye) {
        matches.push({ id: uid("m"), round: r + 1, homeId: home, awayId: away, homeGoals: null, awayGoals: null, played: false, leg: 1 });
      }
    }
    // rotate (keep first fixed)
    const fixed = arr[0];
    const rest = arr.slice(1);
    rest.unshift(rest.pop());
    arr = [fixed, ...rest];
  }
  if (doubleLeg) {
    const secondLeg = matches.map(m => ({
      id: uid("m"), round: m.round + rounds, homeId: m.awayId, awayId: m.homeId,
      homeGoals: null, awayGoals: null, played: false, leg: 2,
    }));
    return matches.concat(secondLeg);
  }
  return matches;
}

/* ---------------------------------------------------------------------------
   Cup format (World Cup / Champions League / Euro style): group stage,
   then a knockout bracket sized automatically from the qualifier count so
   it always lands on a clean round (final, semis, quarters, round of 16...).
   Group size (max 5) and qualifiers-per-group (max 4, and never more than
   the group size) are configurable by the person creating the tournament;
   these defaults are just a sensible starting point for the UI.
--------------------------------------------------------------------------- */
function defaultCupSettings() {
  return { groupSize: 4, qualifiersPerGroup: 2 };
}

function generateCupGroups(playerIds, groupSize, qualifiersPerGroup) {
  const real = playerIds.filter(id => id !== "__BYE__");
  const gs = Math.max(2, Math.min(5, groupSize || 4));
  const qpg = Math.max(1, Math.min(4, Math.min(qualifiersPerGroup || 2, gs)));
  const numGroups = Math.max(1, Math.ceil(real.length / gs));
  const shuffled = shuffle(real);
  const groups = Array.from({ length: numGroups }, (_, i) => ({
    name: `المجموعة ${String.fromCharCode(65 + i)}`,
    playerIds: [],
  }));
  shuffled.forEach((id, idx) => groups[idx % numGroups].playerIds.push(id));
  return { groups, qualifiersPerGroup: qpg };
}

function generateCupMatches(groups) {
  const matches = [];
  groups.forEach((g, gi) => {
    const groupMatches = generateRoundRobin(g.playerIds, false);
    groupMatches.forEach(m => { m.stage = "group"; m.groupIndex = gi; });
    matches.push(...groupMatches);
  });
  return matches;
}

function isGroupStageComplete(t) {
  if (t.type !== "cup") return true;
  const groupMatches = t.matches.filter(m => m.stage === "group");
  return groupMatches.length > 0 && groupMatches.every(m => m.played);
}

/* Once every group match is played, seed the top finishers from each group
   into a knockout bracket (reusing the same bracket engine as plain
   knockout tournaments). No-ops if the bracket already exists. */
function progressCupFromGroupsToKnockout(t) {
  if (t.type !== "cup" || !isGroupStageComplete(t)) return;
  if (t.matches.some(m => m.stage === "knockout")) return;
  let qualifiers = [];
  t.groups.forEach((g, gi) => {
    const standings = computeGroupStandings(t, gi);
    qualifiers.push(...standings.slice(0, t.qualifiersPerGroup || 2).map(r => r.id));
  });
  const koMatches = generateKnockout(qualifiers, t.legMode === "double");
  t.matches.push(...koMatches);
  pushNotification(`انتهى دور المجموعات! بدأ الدور الإقصائي`, "⚔");
}

/* ---------------------------------------------------------------------------
   Shared standings engine — used for plain league tables, cup group
   tables, and the (largely cosmetic) knockout standings view. Bonus points
   (5+ goals scored, clean sheet) apply only when explicitly enabled on the
   tournament's points system.
--------------------------------------------------------------------------- */
function computeStandingsFromMatches(playerIds, matches, pointsSystem) {
  const pts = pointsSystem || { win: 3, draw: 1, loss: 0 };
  const table = {};
  playerIds.filter(id => id !== "__BYE__").forEach(id => {
    table[id] = { id, played: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 };
  });
  matches.filter(m => m.played && m.homeId && m.awayId && m.homeId !== "__BYE__" && m.awayId !== "__BYE__").forEach(m => {
    const h = table[m.homeId], a = table[m.awayId];
    if (!h || !a) return;
    h.played++; a.played++;
    h.gf += m.homeGoals; h.ga += m.awayGoals;
    a.gf += m.awayGoals; a.ga += m.homeGoals;
    if (m.homeGoals > m.awayGoals) { h.w++; h.pts += pts.win; a.l++; a.pts += pts.loss; }
    else if (m.homeGoals < m.awayGoals) { a.w++; a.pts += pts.win; h.l++; h.pts += pts.loss; }
    else if (m.penaltyWinner === m.homeId) { h.w++; h.pts += pts.win; a.l++; a.pts += pts.loss; }
    else if (m.penaltyWinner === m.awayId) { a.w++; a.pts += pts.win; h.l++; h.pts += pts.loss; }
    else { h.d++; a.d++; h.pts += pts.draw; a.pts += pts.draw; }
    if (pts.bonusFiveGoals) {
      if (m.homeGoals >= 5) h.pts += 1;
      if (m.awayGoals >= 5) a.pts += 1;
    }
    if (pts.bonusCleanSheet) {
      if (m.awayGoals === 0) h.pts += 2;
      if (m.homeGoals === 0) a.pts += 2;
    }
  });
  Object.values(table).forEach(r => (r.gd = r.gf - r.ga));
  const rows = Object.values(table).sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf);
  rows.forEach((r, i) => (r.rank = i + 1));
  return rows;
}

function computeGroupStandings(t, groupIndex) {
  if (!t.groups || !t.groups[groupIndex]) return [];
  const group = t.groups[groupIndex];
  const groupMatches = t.matches.filter(m => m.stage === "group" && m.groupIndex === groupIndex);
  return computeStandingsFromMatches(group.playerIds, groupMatches, t.pointsSystem);
}

/* Build the one or two match records for a single knockout tie. Doubles
   play a return leg with home/away swapped; both share a tieId so they can
   be aggregated together later. */
function makeKoTie(homeId, awayId, round, slot, doubleLeg) {
  const isBye = !homeId || !awayId;
  const tieId = uid("tie");
  if (isBye) {
    return [{
      id: uid("m"), tieId, round, homeId, awayId,
      homeGoals: null, awayGoals: null, played: true, leg: 1,
      bracketSlot: slot, isBye: true, byeWinner: (homeId || awayId),
      penaltyWinner: null, penaltyHome: null, penaltyAway: null, stage: "knockout",
    }];
  }
  const leg1 = {
    id: uid("m"), tieId, round, homeId, awayId,
    homeGoals: null, awayGoals: null, played: false, leg: 1,
    bracketSlot: slot, isBye: false, byeWinner: null,
    penaltyWinner: null, penaltyHome: null, penaltyAway: null, stage: "knockout",
  };
  if (!doubleLeg) return [leg1];
  const leg2 = {
    id: uid("m"), tieId, round, homeId: awayId, awayId: homeId,
    homeGoals: null, awayGoals: null, played: false, leg: 2,
    bracketSlot: slot, isBye: false, byeWinner: null,
    penaltyWinner: null, penaltyHome: null, penaltyAway: null, stage: "knockout",
  };
  return [leg1, leg2];
}

function generateKnockout(playerIds, doubleLeg) {
  // simple single-elimination bracket, byes if not power of 2
  let ids = shuffle(playerIds.slice());
  let size = 1;
  while (size < ids.length) size *= 2;
  while (ids.length < size) ids.push(null); // bye
  const matches = [];
  for (let i = 0; i < ids.length; i += 2) {
    matches.push(...makeKoTie(ids[i], ids[i + 1], 1, i / 2, !!doubleLeg));
  }
  return matches;
}

/* All match records (1 or 2 legs) belonging to one knockout tie. */
function tieMatches(t, tieId) {
  return t.matches.filter(m => m.tieId === tieId);
}

/* Aggregate result for a knockout tie across its leg(s): which two players
   are involved, their combined goals, and the winner (once decided —
   including via a penalty shootout on an aggregate draw). */
function tieAggregate(t, tieId) {
  const legs = tieMatches(t, tieId);
  if (!legs.length) return null;
  if (legs[0].isBye) {
    return { teamA: legs[0].byeWinner, teamB: null, aggA: null, aggB: null, allPlayed: true, winner: legs[0].byeWinner, isBye: true, legs };
  }
  const teamA = legs[0].homeId, teamB = legs[0].awayId; // fixed identity regardless of leg
  const allPlayed = legs.every(m => m.played);
  let aggA = 0, aggB = 0;
  legs.forEach(m => {
    if (m.homeId === teamA) { aggA += (m.homeGoals || 0); aggB += (m.awayGoals || 0); }
    else { aggA += (m.awayGoals || 0); aggB += (m.homeGoals || 0); }
  });
  let winner = null;
  if (allPlayed) {
    if (aggA > aggB) winner = teamA;
    else if (aggB > aggA) winner = teamB;
    else {
      const decider = legs[legs.length - 1];
      winner = decider.penaltyWinner || null;
    }
  }
  return { teamA, teamB, aggA, aggB, allPlayed, winner, isBye: false, legs };
}

/* Determine the winner of a single knockout match record, or null if
   undecided. Kept for call sites that only have one leg in hand; for
   tie-aware (double-leg) decisions use tieAggregate/tieWinner instead. */
function knockoutWinner(m) {
  if (m.isBye) return m.byeWinner;
  if (!m.played) return null;
  if (m.homeGoals > m.awayGoals) return m.homeId;
  if (m.awayGoals > m.homeGoals) return m.awayId;
  return m.penaltyWinner || null; // draw: needs a penalty-shootout winner to proceed
}

function tieWinner(t, tieId) {
  const agg = tieAggregate(t, tieId);
  return agg ? agg.winner : null;
}

/* After a knockout match is decided, generate the next round once every
   tie in the current round is resolved (all legs played, and any
   aggregate draw settled by penalties), or crown the champion once one
   player remains. Works for both plain knockout tournaments and the
   knockout phase of a cup tournament (filters strictly by stage so group
   matches never interfere). */
function progressKnockout(t) {
  const koMatches = t.matches.filter(m => m.stage === "knockout");
  if (!koMatches.length) return;
  const maxRound = koMatches.reduce((m, x) => Math.max(m, x.round), 1);
  const roundMatches = koMatches.filter(m => m.round === maxRound);
  if (!roundMatches.length) return;

  const tieIds = [...new Set(roundMatches.map(m => m.tieId))];
  const ties = tieIds.map(tid => ({ tid, slot: roundMatches.find(m => m.tieId === tid).bracketSlot, agg: tieAggregate(t, tid) }));
  if (!ties.every(x => x.agg && x.agg.winner !== null)) return;

  const winners = ties
    .slice()
    .sort((a, b) => a.slot - b.slot)
    .map(x => x.agg.winner);

  if (winners.length === 1) {
    t.knockoutChampion = winners[0];
    const finalAgg = ties[0].agg;
    t.knockoutRunnerUp = finalAgg.teamA === winners[0] ? finalAgg.teamB : finalAgg.teamA;
    return;
  }
  const nextRoundExists = koMatches.some(m => m.round === maxRound + 1);
  if (nextRoundExists) return;
  for (let i = 0; i < winners.length; i += 2) {
    t.matches.push(...makeKoTie(winners[i], winners[i + 1], maxRound + 1, i / 2, t.legMode === "double"));
  }
}

/* Remove any bracket rounds generated after `round` — used when a result is
   edited/cleared so the bracket stays consistent. Only touches knockout-stage
   matches; group-stage matches (if any) are left untouched. */
function pruneKnockoutAfterRound(t, round) {
  t.matches = t.matches.filter(m => m.stage !== "knockout" || m.round <= round);
  t.knockoutChampion = null;
  t.knockoutRunnerUp = null;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------------------------------------------------------------------------
   Tournaments
--------------------------------------------------------------------------- */
function createTournament(cfg) {
  const db = loadDB();
  const t = {
    id: uid("trn"),
    name: cfg.name,
    logo: cfg.logo || "🏆",
    type: cfg.type,                 // 'league' | 'cup' | 'knockout'
    leagueId: cfg.leagueId || null, // if type === 'league' or 'cup'
    customLeagueName: cfg.customLeagueName || null,
    legMode: cfg.legMode || "single", // 'single' | 'double'
    pointsSystem: cfg.pointsSystem || { win: 3, draw: 1, loss: 0, bonusFiveGoals: false, bonusCleanSheet: false },
    playerIds: cfg.playerIds.slice(),
    matches: [],
    groups: null,             // set for type === 'cup'
    qualifiersPerGroup: null, // set for type === 'cup'
    standingsHistory: [], // snapshots for rank-change arrows
    status: "ongoing",
    organizerUid: getCloudUser()?.uid || null,
    groupCode: null,
    withdrawnPlayerIds: [],
    createdAt: Date.now(),
    completedAt: null,
    awards: null,
    seasonId: cfg.seasonId || null,
    knockoutChampion: null,
    knockoutRunnerUp: null,
  };
  if (t.type === "knockout") {
    t.matches = generateKnockout(t.playerIds, t.legMode === "double");
  } else if (t.type === "cup") {
    const { groups, qualifiersPerGroup } = generateCupGroups(t.playerIds, cfg.groupSize, cfg.qualifiersPerGroup);
    t.groups = groups;
    t.qualifiersPerGroup = qualifiersPerGroup;
    t.matches = generateCupMatches(groups);
  } else {
    t.matches = generateRoundRobin(t.playerIds, t.legMode === "double");
  }
  db.tournaments.push(t);
  const db2 = loadDB();
  db2.players.forEach(p => {
    if (t.playerIds.includes(p.id)) {
      p.career.tournamentsPlayed += 1;
    }
  });
  saveDB();
  pushNotification(`تم إنشاء بطولة جديدة: ${t.name}`, "🏆");
  return t;
}

function getTournament(id) {
  return loadDB().tournaments.find(t => t.id === id);
}

function ongoingTournaments() {
  return loadDB().tournaments.filter(t => t.status === "ongoing").sort((a, b) => b.createdAt - a.createdAt);
}

function completedTournaments() {
  return loadDB().tournaments.filter(t => t.status === "completed").sort((a, b) => b.completedAt - a.completedAt);
}

function duplicateTournament(id){
  const source=getTournament(id);if(!source)return null;
  return createTournament({name:source.name+" (نسخة)",logo:source.logo,type:source.type,leagueId:source.leagueId,customLeagueName:source.customLeagueName,legMode:source.legMode,pointsSystem:JSON.parse(JSON.stringify(source.pointsSystem||{win:3,draw:1,loss:0})),playerIds:source.playerIds.filter(pid=>pid!=="__BYE__"),groupSize:source.groups?.[0]?.playerIds?.length||4,qualifiersPerGroup:source.qualifiersPerGroup||2});
}
function withdrawPlayerFromTournament(tournamentId,playerId){
  const t=getTournament(tournamentId);if(!t||!t.playerIds.includes(playerId))return false;
  t.withdrawnPlayerIds=Array.isArray(t.withdrawnPlayerIds)?t.withdrawnPlayerIds:[];
  if(t.withdrawnPlayerIds.includes(playerId))return true;
  t.withdrawnPlayerIds.push(playerId);
  const affected=t.matches.filter(m=>!m.played&&(m.homeId===playerId||m.awayId===playerId));
  affected.forEach(m=>recordResult(t.id,m.id,m.homeId===playerId?0:3,m.awayId===playerId?0:3));
  saveDB();return true;
}
function addLatePlayerToTournament(tournamentId,playerId){
  const t=getTournament(tournamentId);if(!t||t.status!=="ongoing"||t.playerIds.includes(playerId)||!getPlayer(playerId))return false;
  const active=t.playerIds.filter(id=>id!=="__BYE__"&&!(t.withdrawnPlayerIds||[]).includes(id));
  if(t.type==="league"){
    const start=t.matches.reduce((max,m)=>Math.max(max,m.round||0),0)+1;t.playerIds.push(playerId);
    active.forEach((opponent,index)=>t.matches.push({id:uid("m"),round:start+index,homeId:playerId,awayId:opponent,homeGoals:null,awayGoals:null,played:false,leg:1,lateJoin:true}));
  }else if(t.type==="cup"){
    const gi=t.groups.reduce((best,g,i)=>g.playerIds.length<t.groups[best].playerIds.length?i:best,0),group=t.groups[gi];
    const start=t.matches.filter(m=>m.stage==="group").reduce((max,m)=>Math.max(max,m.round||0),0)+1;
    t.playerIds.push(playerId);group.playerIds.push(playerId);
    t.matches=t.matches.filter(m=>m.stage!=="knockout");
    group.playerIds.filter(id=>id!==playerId).forEach((opponent,index)=>t.matches.push({id:uid("m"),round:start+index,homeId:playerId,awayId:opponent,homeGoals:null,awayGoals:null,played:false,leg:1,stage:"group",groupIndex:gi,lateJoin:true}));
    t.knockoutChampion=null;t.knockoutRunnerUp=null;
  }else return false;
  saveDB();return true;
}
function computeRivalryStats(playerId){
  const tally={};loadDB().tournaments.forEach(t=>t.matches.filter(m=>m.played&&!m.cancelled).forEach(m=>{
    if(m.homeId!==playerId&&m.awayId!==playerId)return;
    const opponentId=m.homeId===playerId?m.awayId:m.homeId;
    if(!opponentId||opponentId==="__BYE__")return;
    const mine=m.homeId===playerId?m.homeGoals:m.awayGoals, theirs=m.homeId===playerId?m.awayGoals:m.homeGoals;
    const row=tally[opponentId]||(tally[opponentId]={winsAgainstMe:0,myWins:0,draws:0,played:0});
    row.played++;if(mine>theirs)row.myWins++;else if(mine<theirs)row.winsAgainstMe++;else row.draws++;
  }));
  const rows=Object.keys(tally).map(id=>({playerId:id,...tally[id]}));
  return {mostBeatsMe:rows.filter(r=>r.winsAgainstMe).sort((a,b)=>b.winsAgainstMe-a.winsAgainstMe)[0]||null,mostIBeat:rows.filter(r=>r.myWins).sort((a,b)=>b.myWins-a.myWins)[0]||null};
}

function deleteTournament(id) {
  const db = loadDB();
  const t = db.tournaments.find(x => x.id === id);
  db.tournaments = db.tournaments.filter(x => x.id !== id);
  db.seasons.forEach(s => { s.tournamentIds = s.tournamentIds.filter(tid => tid !== id); });
  saveDB();
  recomputeCareerStatsForTournament(); // refresh all player stats now that this tournament is gone
  if (t) pushNotification(`تم حذف بطولة: ${t.name}`, "🗑");
}

/* Continue imported EFM v1 UCL / group tournaments with the current knockout engine.
   Existing imported brackets are left untouched; this only creates a bracket when the
   imported format's qualification phase is complete and no knockout fixtures exist. */
function progressImportedArchiveBracket(t) {
  if (!t || !t.archiveType || t.matches.some(m => m.stage === "knockout")) return;
  const activeIds = ids => ids.filter(id => id && id !== "__BYE__" && !(t.withdrawnPlayerIds || []).includes(id));
  if (t.archiveType === "ucl") {
    const phase = t.matches.filter(m => m.stage !== "knockout");
    if (!phase.length || !phase.every(m => m.played)) return;
    const rows = computeStandings(t).filter(r => activeIds([r.id]).length);
    const count = Math.max(2, Math.min(Number(t.archiveQualifiers) || 8, rows.length));
    const qualified = rows.slice(0, count).map(r => r.id);
    if (qualified.length >= 2) t.matches.push(...generateKnockout(qualified, Number(t.archiveKoLegs) > 1));
    return;
  }
  if (t.archiveType !== "wc" && t.archiveType !== "euro") return;
  const groupMatches = t.matches.filter(m => m.stage === "group");
  if (!groupMatches.length || !groupMatches.every(m => m.played) || !Array.isArray(t.groups) || !t.groups.length) return;
  const tables = t.groups.map((g, i) => computeGroupStandings(t, i).filter(r => activeIds([r.id]).length));
  let qualified = tables.flatMap(rows => rows.slice(0, 2).map(r => r.id));
  if (t.archiveType === "euro") {
    const third = tables.map(rows => rows[2]).filter(Boolean).sort((a, b) =>
      (b.pts / Math.max(1, b.played || b.p || 0)) - (a.pts / Math.max(1, a.played || a.p || 0)) ||
      (b.gd / Math.max(1, b.played || b.p || 0)) - (a.gd / Math.max(1, a.played || a.p || 0)) ||
      (b.gf / Math.max(1, b.played || b.p || 0)) - (a.gf / Math.max(1, a.played || a.p || 0)));
    let size = 1;
    while (size < qualified.length) size *= 2;
    qualified.push(...third.slice(0, Math.max(0, size - qualified.length)).map(r => r.id));
  }
  qualified = [...new Set(qualified)];
  if (qualified.length >= 2) t.matches.push(...generateKnockout(qualified, Number(t.archiveKoLegs) > 1));
}

/* Record / update a match result and update career stats incrementally-safe
   (recomputation-based to avoid double counting on edits). penaltyHome/
   penaltyAway are the actual shootout score, only used (and only stored)
   when this result leaves the tie's aggregate level after all its legs
   are played. */
function recordResult(tournamentId, matchId, homeGoals, awayGoals, penaltyHome, penaltyAway) {
  const t = getTournament(tournamentId);
  const m = t.matches.find(mm => mm.id === matchId);
  if (!m) return;
  m.homeGoals = homeGoals;
  m.awayGoals = awayGoals;
  m.played = true;
  m.playedAt = Date.now();
  if (m.stage === "knockout") {
    const agg = tieAggregate(t, m.tieId);
    if (agg && agg.allPlayed && agg.aggA === agg.aggB && penaltyHome != null && penaltyAway != null) {
      m.penaltyHome = penaltyHome;
      m.penaltyAway = penaltyAway;
      m.penaltyWinner = penaltyHome > penaltyAway ? m.homeId : m.awayId;
    } else {
      m.penaltyHome = null; m.penaltyAway = null; m.penaltyWinner = null;
    }
  }
  progressImportedArchiveBracket(t);
  if (t.type === "cup") {
    progressCupFromGroupsToKnockout(t); // no-op unless the group stage just completed
  }
  progressKnockout(t); // no-op unless a full knockout round was just decided
  recomputeCareerStatsForTournament(t);
  if (t.type !== "cup") snapshotStandings(t);
  saveDB();
}

function clearResult(tournamentId, matchId) {
  const t = getTournament(tournamentId);
  const m = t.matches.find(mm => mm.id === matchId);
  if (!m) return;
  if (m.isBye) return; // byes cannot be edited
  m.homeGoals = null; m.awayGoals = null; m.played = false;
  m.penaltyWinner = null; m.penaltyHome = null; m.penaltyAway = null;
  if (m.stage === "knockout") {
    // clearing any leg invalidates a previously-decided shootout for the
    // whole tie, so wipe penalty data off every leg sharing this tieId
    tieMatches(t, m.tieId).forEach(x => { x.penaltyWinner = null; x.penaltyHome = null; x.penaltyAway = null; });
    pruneKnockoutAfterRound(t, m.round);
  } else if (m.stage === "group" && t.matches.some(x => x.stage === "knockout")) {
    // editing a group score after the bracket was already seeded invalidates
    // it — wipe the knockout stage so it gets regenerated once groups settle
    t.matches = t.matches.filter(x => x.stage !== "knockout");
    t.knockoutChampion = null;
    t.knockoutRunnerUp = null;
  }
  recomputeCareerStatsForTournament(t);
  saveDB();
}

/* Recompute this tournament's contribution to each involved player's career
   stats by fully rebuilding from match log (idempotent & edit-safe). */
function recomputeCareerStatsForTournament(t) {
  const db = loadDB();

  // Simplify: fully rebuild each player's career totals from scratch across
  // ALL tournaments they appear in, each time a result changes. This keeps
  // numbers always consistent even after editing old scores. Achievements
  // already unlocked are preserved so recompute never re-awards XP/coins.
  db.players.forEach(p => {
    const keepAchievements = (p.career && p.career.achievements) ? p.career.achievements.slice() : [];
    p.career = blankCareer();
    p.career.achievements = keepAchievements;
  });

  db.tournaments.forEach(trn => {
    const perPlayer = {};
    trn.playerIds.filter(id => id !== "__BYE__").forEach(id => (perPlayer[id] = { streak: 0, unbeaten: 0 }));

    trn.matches
      .filter(m => m.played && m.homeId !== "__BYE__" && m.awayId !== "__BYE__" && m.homeId && m.awayId)
      .sort((a, b) => a.round - b.round)
      .forEach(m => {
        const home = getPlayer(m.homeId);
        const away = getPlayer(m.awayId);
        if (!home || !away) return;
        [ { self: home, sg: m.homeGoals, og: m.awayGoals },
          { self: away, sg: m.awayGoals, og: m.homeGoals } ].forEach(({ self, sg, og }) => {
          const c = self.career;
          c.matchesPlayed += 1;
          c.goals += sg;
          c.goalsConceded += og;
          if (og === 0) c.cleanSheets += 1;
          if (sg >= 5) c.fiveStars += 1;
          else if (sg >= 3) c.hattricks += 1;
          const margin = sg - og;
          const st = perPlayer[self.id] || { streak: 0, unbeaten: 0 };
          if (sg > og) {
            c.wins += 1; st.streak += 1; st.unbeaten += 1;
            c.bestWinStreak = Math.max(c.bestWinStreak, st.streak);
            c.bestUnbeatenStreak = Math.max(c.bestUnbeatenStreak, st.unbeaten);
            if (margin >= 4) c.bonusCount += 1; // dominant win bonus
            if (!c.biggestWin || margin > c.biggestWin.margin) {
              c.biggestWin = { score: `${sg}-${og}`, margin, opponent: (self === home ? away.name : home.name) };
            }
          } else if (sg === og) {
            c.draws += 1; st.streak = 0; st.unbeaten += 1;
            c.bestUnbeatenStreak = Math.max(c.bestUnbeatenStreak, st.unbeaten);
          } else {
            c.losses += 1; st.streak = 0; st.unbeaten = 0;
          }
          perPlayer[self.id] = st;
        });
      });
  });

  // tournament wins (based on final standings, only for completed tournaments)
  db.tournaments.filter(trn => trn.status === "completed" && trn.awards && trn.awards.champion).forEach(trn => {
    const champ = getPlayer(trn.awards.champion);
    if (champ) champ.career.tournamentsWon += 1;
  });
  // tournamentsPlayed: count distinct tournaments a player belongs to
  db.players.forEach(p => (p.career.tournamentsPlayed = 0));
  db.tournaments.forEach(trn => {
    trn.playerIds.filter(id => id !== "__BYE__").forEach(id => {
      const p = getPlayer(id);
      if (p) p.career.tournamentsPlayed += 1;
    });
  });

  // achievements + xp for goals/wins recorded this pass (idempotent: only fires once per id)
  db.players.forEach(p => checkAchievements(p));
}

/* ---------------------------------------------------------------------------
   Standings (with rank-change tracking)
--------------------------------------------------------------------------- */
function computeStandings(t) {
  const rows = computeStandingsFromMatches(t.playerIds, t.matches, t.pointsSystem);

  const prev = (t.standingsHistory && t.standingsHistory.length)
    ? t.standingsHistory[t.standingsHistory.length - 1] : null;
  rows.forEach(r => {
    const prevRank = prev ? prev[r.id] : null;
    r.trend = prevRank == null ? "new" : prevRank === r.rank ? "same" : prevRank > r.rank ? "up" : "down";
    r.trendDelta = prevRank == null ? 0 : prevRank - r.rank;
  });
  return rows;
}

function snapshotStandings(t) {
  const rows = computeStandings(t);
  const snap = {};
  rows.forEach(r => (snap[r.id] = r.rank));
  t.standingsHistory.push(snap);
  if (t.standingsHistory.length > 200) t.standingsHistory.shift();
}

/* Finalize a tournament: compute awards, mark completed */
function completeTournament(tournamentId) {
  const t = getTournament(tournamentId);
  if (!t) return null;
  if (t.type === "knockout" && !t.knockoutChampion) return null; // bracket not finished yet
  if (t.type === "cup" && !t.knockoutChampion) return null; // group stage or bracket not finished yet
  const standings = computeStandings(t);
  if (!standings.length) return null;

  const byGoals = standings.slice().sort((a, b) => b.gf - a.gf)[0];
  const byConceded = standings.slice().sort((a, b) => a.ga - b.ga)[0];
  const byCleanSheetPlayers = t.playerIds.filter(id => id !== "__BYE__").map(id => {
    const p = getPlayer(id);
    const cs = t.matches.filter(m => m.played &&
      ((m.homeId === id && m.awayGoals === 0) || (m.awayId === id && m.homeGoals === 0))).length;
    return { id, cs };
  }).sort((a, b) => b.cs - a.cs)[0];

  const usesBracket = t.type === "knockout" || t.type === "cup";
  const champion = usesBracket ? t.knockoutChampion : (standings[0] ? standings[0].id : null);
  const runnerUp = usesBracket ? t.knockoutRunnerUp : (standings[1] ? standings[1].id : null);
  const third = usesBracket ? null : (standings[2] ? standings[2].id : null);

  t.awards = {
    champion, runnerUp, third,
    topScorer: byGoals ? byGoals.id : null,
    bestDefense: byConceded ? byConceded.id : null,
    bestGK: byCleanSheetPlayers ? byCleanSheetPlayers.id : null,
    fiveStarKing: (() => {
      const db = loadDB();
      const list = t.playerIds.filter(id => id !== "__BYE__").map(id => {
        const p = getPlayer(id);
        return { id, n: p ? p.career.fiveStars : 0 };
      }).sort((a, b) => b.n - a.n);
      return list.length && list[0].n > 0 ? list[0].id : null;
    })(),
  };
  t.status = "completed";
  t.completedAt = Date.now();

  // rewards — champion/runner-up get top placement XP regardless of format,
  // everyone else is rewarded by league position (or participation, for knockout/cup)
  const db = loadDB();
  standings.forEach((row) => {
    const p = getPlayer(row.id);
    if (!p) return;
    let idx = 3; // default "participation" tier
    if (row.id === champion) idx = 0;
    else if (row.id === runnerUp) idx = 1;
    else if (row.id === third) idx = 2;
    else if (!usesBracket) idx = standings.findIndex(r => r.id === row.id);
    const placementXP = idx === 0 ? 300 : idx === 1 ? 180 : idx === 2 ? 120 : 60;
    addXP(p, placementXP);
  });

  recomputeCareerStatsForTournament(t); // re-run so tournamentsWon + achievements catch up
  saveDB();
  pushNotification(`انتهت بطولة ${t.name}!`, "🎉");
  return t;
}

/* ---------------------------------------------------------------------------
   Seasons
--------------------------------------------------------------------------- */
function createSeason(name, tournamentConfigs) {
  // tournamentConfigs: array of {name, type, leagueId, legMode, pointsSystem, playerIds, rules, logo}
  const db = loadDB();
  const season = { id: uid("szn"), name, tournamentIds: [], status: "ongoing", createdAt: Date.now(), completedAt: null };
  db.seasons.push(season);
  saveDB();
  tournamentConfigs.forEach(cfg => {
    const t = createTournament({ ...cfg, seasonId: season.id });
    season.tournamentIds.push(t.id);
  });
  saveDB();
  return season;
}

function getSeason(id) { return loadDB().seasons.find(s => s.id === id); }
function allSeasons() { return loadDB().seasons.slice().sort((a, b) => b.createdAt - a.createdAt); }

function seasonTournaments(season) {
  return season.tournamentIds.map(id => getTournament(id)).filter(Boolean);
}

/* Aggregate season standings: sum of points across all tournaments in season
   using each tournament's own points system, plus champion bonus. */
function computeSeasonStandings(season) {
  const trns = seasonTournaments(season);
  const table = {};
  trns.forEach(t => {
    const rows = computeStandings(t);
    rows.forEach(r => {
      if (!table[r.id]) table[r.id] = { id: r.id, pts: 0, goals: 0, cleanSheets: 0, titles: 0, played: 0 };
      table[r.id].pts += r.pts;
      table[r.id].goals += r.gf;
      table[r.id].played += r.played;
    });
    if (t.status === "completed" && t.awards && t.awards.champion) {
      if (table[t.awards.champion]) {
        table[t.awards.champion].pts += 10; // champion bonus
        table[t.awards.champion].titles += 1;
      }
    }
  });
  return Object.values(table).sort((a, b) => b.pts - a.pts || b.goals - a.goals);
}

function completeSeason(seasonId) {
  const season = getSeason(seasonId);
  if (!season) return null;
  const standings = computeSeasonStandings(season);
  season.status = "completed";
  season.completedAt = Date.now();
  season.finalStandings = standings;
  season.champion = standings.length ? standings[0].id : null;
  saveDB();
  pushNotification(`انتهى الموسم: ${season.name}`, "👑");
  return season;
}

/* ---------------------------------------------------------------------------
   Statistics (global / per-tournament) — 40+ computed metrics
--------------------------------------------------------------------------- */
/* Lightweight, real (not decorative) data for the home-page dashboard:
   totals, the most recently created ongoing tournament, its top scorers,
   the global top scorer, and the most recently played match anywhere. */
function computeHomeDashboard() {
  const db = loadDB();
  const players = db.players;
  const totalGoals = players.reduce((s, p) => s + p.career.goals, 0);
  const totalMatches = db.tournaments.reduce((s, t) => s + t.matches.filter(m => m.played).length, 0);
  const topScorer = players.slice().sort((a, b) => b.career.goals - a.career.goals)[0] || null;

  const ongoing = ongoingTournaments().slice().sort((a, b) => b.createdAt - a.createdAt);
  const ct = ongoing[0] || null;

  let topPlayersInCurrent = [];
  if (ct) {
    const goalsByPlayer = {};
    ct.playerIds.forEach(id => { goalsByPlayer[id] = 0; });
    ct.matches.forEach(m => {
      if (!m.played || m.isBye) return;
      if (m.homeId) goalsByPlayer[m.homeId] = (goalsByPlayer[m.homeId] || 0) + (m.homeGoals || 0);
      if (m.awayId) goalsByPlayer[m.awayId] = (goalsByPlayer[m.awayId] || 0) + (m.awayGoals || 0);
    });
    topPlayersInCurrent = ct.playerIds
      .map(id => ({ id, goals: goalsByPlayer[id] || 0 }))
      .sort((a, b) => b.goals - a.goals)
      .slice(0, 3);
  }

  let lastMatch = null;
  db.tournaments.forEach(t => {
    t.matches.forEach(m => {
      if (m.played && !m.isBye && m.playedAt && (!lastMatch || m.playedAt > lastMatch.playedAt)) lastMatch = m;
    });
  });

  return {
    totalGoals,
    totalMatches,
    playerCount: players.length,
    topScorer: topScorer ? { id: topScorer.id, goals: topScorer.career.goals, matches: topScorer.career.matchesPlayed } : null,
    currentTournament: ct ? {
      id: ct.id, name: ct.name, logo: ct.logo,
      matchesPlayed: ct.matches.filter(m => m.played).length,
      matchesTotal: ct.matches.filter(m => !m.isBye).length,
      playerCount: ct.playerIds.length,
    } : null,
    topPlayersInCurrent,
    lastMatch: lastMatch ? { homeId: lastMatch.homeId, awayId: lastMatch.awayId, homeGoals: lastMatch.homeGoals, awayGoals: lastMatch.awayGoals } : null,
    unreadNotifications: (db.notifications || []).filter(n => !n.read).length,
  };
}

/* ---------------------------------------------------------------------
   Rough, transparent (not statistically rigorous) live win-probability
   estimate per still-active player — recalculated fresh from the
   tournament's current state every time it's called, so it naturally
   updates after every match result.
--------------------------------------------------------------------- */
function computeWinProbabilities(t) {
  const probs = {};
  if (t.type === "league") {
    const rows = computeStandings(t);
    if (!rows.length) return probs;
    let sum = 0;
    const proj = {};
    rows.forEach(r => {
      const remaining = t.matches.filter(m => !m.played && (m.homeId === r.id || m.awayId === r.id)).length;
      const ppg = r.played ? r.pts / r.played : 1.3;
      proj[r.id] = Math.max(0.15, r.pts + remaining * ppg + r.gd * 0.06);
      sum += proj[r.id];
    });
    rows.forEach(r => { probs[r.id] = Math.round((proj[r.id] / sum) * 1000) / 10; });
    return probs;
  }
  if (t.type === "cup" && !t.matches.some(m => m.stage === "knockout")) {
    const groupCount = (t.groups || []).length || 1;
    (t.groups || []).forEach((g, gi) => {
      const rows = computeGroupStandings(t, gi);
      if (!rows.length) return;
      let sum = 0;
      const proj = {};
      rows.forEach(r => {
        const remaining = t.matches.filter(m => m.stage === "group" && m.groupIndex === gi && !m.played && (m.homeId === r.id || m.awayId === r.id)).length;
        const ppg = r.played ? r.pts / r.played : 1.3;
        proj[r.id] = Math.max(0.15, r.pts + remaining * ppg + r.gd * 0.06);
        sum += proj[r.id];
      });
      rows.forEach(r => { probs[r.id] = Math.round((proj[r.id] / sum) * (100 / groupCount) * 10) / 10; });
    });
    return probs;
  }
  // knockout stage — either a pure knockout tournament, or a cup that has
  // reached its bracket phase
  const koMatches = t.matches.filter(m => m.stage === "knockout" || t.type === "knockout");
  if (!koMatches.length) return probs;
  const tieIds = [...new Set(koMatches.map(m => m.tieId))];
  const eliminated = new Set();
  tieIds.forEach(tid => {
    const agg = tieAggregate(t, tid);
    if (agg && agg.allPlayed && agg.winner) {
      const loser = agg.teamA === agg.winner ? agg.teamB : agg.teamA;
      if (loser) eliminated.add(loser);
    }
  });
  const pool = t.type === "knockout" ? t.playerIds : [...new Set(koMatches.flatMap(m => [m.homeId, m.awayId]).filter(Boolean))];
  const alive = pool.filter(id => id && !eliminated.has(id));
  if (!alive.length) return probs;
  const weight = {};
  alive.forEach(id => { weight[id] = 1; });
  t.matches.forEach(m => {
    if (!m.played || m.isBye) return;
    if (alive.includes(m.homeId)) weight[m.homeId] += (m.homeGoals || 0) * 0.4;
    if (alive.includes(m.awayId)) weight[m.awayId] += (m.awayGoals || 0) * 0.4;
  });
  const total = alive.reduce((s, id) => s + weight[id], 0);
  alive.forEach(id => { probs[id] = Math.round((weight[id] / total) * 1000) / 10; });
  return probs;
}

/* Live prediction for an unplayed match — recomputed fresh every call from
   current probabilities, so it updates after every other result too. Not
   stored; purely for display before the match is decided. */
function liveMatchPrediction(t, m) {
  if (!m.homeId || !m.awayId || m.isBye) return null;
  const probs = computeWinProbabilities(t);
  const hp = probs[m.homeId] || 0, ap = probs[m.awayId] || 0;
  return Math.abs(hp - ap) < 0.5 ? null : (hp > ap ? m.homeId : m.awayId);
}

/* Freeze the prediction for a match right before its result is recorded,
   so it can later be compared against what actually happened. Call this
   immediately before recordResult(); once frozen it never changes. */
function ensureMatchPrediction(t, m) {
  if (m.predictedWinnerId !== undefined) return m.predictedWinnerId;
  m.predictedWinnerId = liveMatchPrediction(t, m);
  saveDB();
  return m.predictedWinnerId;
}


function computeGlobalStatistics() {
  const db = loadDB();
  const players = db.players;
  const stat = (label, icon, value, sub) => ({ label, icon, value, sub: sub || "" });
  const withMin = (arr, minMatches) => arr.filter(p => p.career.matchesPlayed >= minMatches);
  const top = (arr, fn, dir = "max") => {
    if (!arr.length) return null;
    return arr.slice().sort((a, b) => dir === "max" ? fn(b) - fn(a) : fn(a) - fn(b))[0];
  };
  const named = p => p ? p.name : "—";

  const totalMatches = db.tournaments.reduce((s, t) => s + t.matches.filter(m => m.played).length, 0);
  const totalGoals = players.reduce((s, p) => s + p.career.goals, 0);
  const totalCleanSheets = players.reduce((s, p) => s + p.career.cleanSheets, 0);

  const list = [];
  const topScorer = top(players, p => p.career.goals);
  list.push(stat("أكثر لاعب تسجيلاً", STAT_ICONS["⚽"], named(topScorer), topScorer ? `${topScorer.career.goals} هدف` : ""));

  const mostConceded = top(players, p => p.career.goalsConceded);
  list.push(stat("أكثر لاعب استقبالاً للأهداف", STAT_ICONS["🥅"], named(mostConceded), mostConceded ? `${mostConceded.career.goalsConceded} هدف` : ""));

  const mostCS = top(players, p => p.career.cleanSheets);
  list.push(stat("أكثر شباك نظيفة", STAT_ICONS["🧤"], named(mostCS), mostCS ? `${mostCS.career.cleanSheets} شباك` : ""));

  const mostWins = top(players, p => p.career.wins);
  list.push(stat("أكثر لاعب فوزاً", STAT_ICONS["✅"], named(mostWins), mostWins ? `${mostWins.career.wins} فوز` : ""));

  const mostDraws = top(players, p => p.career.draws);
  list.push(stat("أكثر لاعب تعادلاً", STAT_ICONS["🤝"], named(mostDraws), mostDraws ? `${mostDraws.career.draws} تعادل` : ""));

  const mostLosses = top(players, p => p.career.losses);
  list.push(stat("أكثر لاعب خسارةً", STAT_ICONS["❌"], named(mostLosses), mostLosses ? `${mostLosses.career.losses} خسارة` : ""));

  const biggestWinP = top(players.filter(p => p.career.biggestWin), p => p.career.biggestWin.margin);
  list.push(stat("أكبر نتيجة فوز", STAT_ICONS["💥"], biggestWinP ? `${named(biggestWinP)} (${biggestWinP.career.biggestWin.score})` : "—", biggestWinP ? `ضد ${biggestWinP.career.biggestWin.opponent}` : ""));

  const bestAttack = top(withMin(players, 3), p => p.career.goals / p.career.matchesPlayed);
  list.push(stat("أفضل هجوم (معدل)", STAT_ICONS["🎯"], named(bestAttack), bestAttack ? `${(bestAttack.career.goals / bestAttack.career.matchesPlayed).toFixed(2)} هدف/مباراة` : ""));

  const bestDefense = top(withMin(players, 3), p => p.career.goalsConceded / p.career.matchesPlayed, "min");
  list.push(stat("أفضل دفاع (معدل)", STAT_ICONS["🛡"], named(bestDefense), bestDefense ? `${(bestDefense.career.goalsConceded / bestDefense.career.matchesPlayed).toFixed(2)} هدف/مباراة` : ""));

  const mostHatt = top(players, p => p.career.hattricks);
  list.push(stat("أكثر هاتريكات", STAT_ICONS["🎩"], named(mostHatt), mostHatt ? `${mostHatt.career.hattricks}` : ""));

  const mostFive = top(players, p => p.career.fiveStars);
  list.push(stat("ملك الخماسيات", STAT_ICONS["🌟"], named(mostFive), mostFive ? `${mostFive.career.fiveStars}` : ""));

  const bestStreak = top(players, p => p.career.bestWinStreak);
  list.push(stat("أطول سلسلة انتصارات", STAT_ICONS["🔥"], named(bestStreak), bestStreak ? `${bestStreak.career.bestWinStreak} مباراة` : ""));

  const bestUnbeaten = top(players, p => p.career.bestUnbeatenStreak);
  list.push(stat("أطول سلسلة بلا هزيمة", STAT_ICONS["🛡"], named(bestUnbeaten), bestUnbeaten ? `${bestUnbeaten.career.bestUnbeatenStreak} مباراة` : ""));

  const mostTitles = top(players, p => p.career.tournamentsWon);
  list.push(stat("أكثر لاعب حصد بطولات", STAT_ICONS["👑"], named(mostTitles), mostTitles ? `${mostTitles.career.tournamentsWon} لقب` : ""));

  const highestLevel = top(players, p => p.level);
  list.push(stat("أعلى مستوى", STAT_ICONS["⭐"], named(highestLevel), highestLevel ? `مستوى ${highestLevel.level}` : ""));

  const mostAchievements = top(players, p => p.career.achievements.length);
  list.push(stat("أكثر الإنجازات", STAT_ICONS["🏅"], named(mostAchievements), mostAchievements ? `${mostAchievements.career.achievements.length} إنجاز` : ""));

  list.push(stat("إجمالي المباريات الملعوبة", STAT_ICONS["📋"], totalMatches));
  list.push(stat("إجمالي الأهداف المسجلة", STAT_ICONS["⚽"], totalGoals));
  list.push(stat("إجمالي الشباك النظيفة", STAT_ICONS["🧤"], totalCleanSheets));
  list.push(stat("متوسط الأهداف لكل مباراة", STAT_ICONS["📊"], totalMatches ? (totalGoals / totalMatches).toFixed(2) : "0"));
  list.push(stat("عدد اللاعبين المسجلين", STAT_ICONS["👥"], players.length));
  list.push(stat("عدد البطولات المكتملة", STAT_ICONS["🏆"], db.tournaments.filter(t => t.status === "completed").length));
  list.push(stat("عدد البطولات الجارية", STAT_ICONS["▶"], db.tournaments.filter(t => t.status === "ongoing").length));
  list.push(stat("عدد المواسم", STAT_ICONS["📅"], db.seasons.length));

  players.forEach(() => {}); // noop guard
  const winPctP = top(withMin(players, 3), p => p.career.wins / p.career.matchesPlayed);
  list.push(stat("أعلى نسبة فوز", STAT_ICONS["📈"], named(winPctP), winPctP ? `${Math.round(100 * winPctP.career.wins / winPctP.career.matchesPlayed)}%` : ""));

  const scoringRateP = top(withMin(players, 3), p => p.career.goals / p.career.matchesPlayed);
  list.push(stat("أعلى نسبة تسجيل", STAT_ICONS["🎯"], named(scoringRateP), scoringRateP ? `${(scoringRateP.career.goals / scoringRateP.career.matchesPlayed).toFixed(2)} هدف/مباراة` : ""));

  const csRateP = top(withMin(players, 3), p => p.career.cleanSheets / p.career.matchesPlayed);
  list.push(stat("أعلى نسبة شباك نظيفة", STAT_ICONS["🧤"], named(csRateP), csRateP ? `${Math.round(100 * csRateP.career.cleanSheets / csRateP.career.matchesPlayed)}%` : ""));

  // most exciting match: combines how advanced the round is (closer to the
  // final = more exciting) with the total goals scored in that match
  let bestMatch = null, bestScore = -1, bestMatchPlayers = null, bestMatchTotalGoals = 0, bestMatchStageLabel = "";
  db.tournaments.forEach(t => {
    const koMatches = t.matches.filter(m => m.stage === "knockout");
    const maxKoRound = koMatches.length ? koMatches.reduce((mx, x) => Math.max(mx, x.round), 1) : 0;
    t.matches.filter(m => m.played && m.homeId && m.awayId && m.homeId !== "__BYE__" && m.awayId !== "__BYE__").forEach(m => {
      const totalGoals = (m.homeGoals || 0) + (m.awayGoals || 0);
      let roundWeight = 0;
      let stageLabel = m.stage === "group" ? "دور المجموعات" : (t.type === "league" ? "الدوري" : "");
      if (m.stage === "knockout" && maxKoRound > 0) {
        roundWeight = m.round / maxKoRound;
        const roundsFromFinal = maxKoRound - m.round;
        stageLabel = roundsFromFinal === 0 ? "النهائي"
          : roundsFromFinal === 1 ? "نصف النهائي"
          : roundsFromFinal === 2 ? "ربع النهائي"
          : `دور الـ${Math.pow(2, roundsFromFinal + 1)}`;
      }
      const score = roundWeight * 1000 + totalGoals;
      if (score > bestScore) {
        bestScore = score; bestMatch = m; bestMatchTotalGoals = totalGoals;
        bestMatchPlayers = [getPlayer(m.homeId), getPlayer(m.awayId)];
        bestMatchStageLabel = stageLabel;
      }
    });
  });
  list.push(stat("أكثر مباراة إثارة", STAT_ICONS["🎢"],
    bestMatch ? `${named(bestMatchPlayers[0])} ${bestMatch.homeGoals}-${bestMatch.awayGoals} ${named(bestMatchPlayers[1])}` : "—",
    bestMatch ? `${bestMatchStageLabel}${bestMatchStageLabel ? " · " : ""}${bestMatchTotalGoals} أهداف مجمعة` : ""));

  // most faced opponent pair
  const pairCount = {};
  db.tournaments.forEach(t => t.matches.filter(m => m.played && m.homeId !== "__BYE__" && m.awayId !== "__BYE__").forEach(m => {
    const key = [m.homeId, m.awayId].sort().join("|");
    pairCount[key] = (pairCount[key] || 0) + 1;
  }));
  let bestPairKey = null, bestPairN = 0;
  Object.entries(pairCount).forEach(([k, n]) => { if (n > bestPairN) { bestPairN = n; bestPairKey = k; } });
  if (bestPairKey) {
    const [id1, id2] = bestPairKey.split("|");
    list.push(stat("أكثر مواجهة متكررة", STAT_ICONS["⚔"], `${named(getPlayer(id1))} × ${named(getPlayer(id2))}`, `${bestPairN} مباريات`));
  } else {
    list.push(stat("أكثر مواجهة متكررة", STAT_ICONS["⚔"], "—"));
  }

  // head-to-head domination: player with best win record vs a single frequent rival
  let domName = "—", domSub = "";
  const h2h = {}; // "a>b" wins of a over b
  db.tournaments.forEach(t => t.matches.filter(m => m.played && m.homeId !== "__BYE__" && m.awayId !== "__BYE__").forEach(m => {
    if (m.homeGoals > m.awayGoals) h2h[`${m.homeId}>${m.awayId}`] = (h2h[`${m.homeId}>${m.awayId}`] || 0) + 1;
    else if (m.awayGoals > m.homeGoals) h2h[`${m.awayId}>${m.homeId}`] = (h2h[`${m.awayId}>${m.homeId}`] || 0) + 1;
  }));
  let bestDomKey = null, bestDomN = 0;
  Object.entries(h2h).forEach(([k, n]) => { if (n > bestDomN) { bestDomN = n; bestDomKey = k; } });
  if (bestDomKey) {
    const [winner, loser] = bestDomKey.split(">");
    domName = `فوز ${named(getPlayer(winner))} على ${named(getPlayer(loser))}`;
    domSub = `${bestDomN} انتصارات`;
  }
  list.push(stat("أكثر لاعب فاز عليه لاعب آخر", STAT_ICONS["🎯"], domName, domSub));

  const mostBonus = top(players, p => p.career.bonusCount);
  list.push(stat("أكثر لاعب حصل على Bonus", STAT_ICONS["🎁"], named(mostBonus), mostBonus ? `${mostBonus.career.bonusCount}` : ""));

  const mostMatches = top(players, p => p.career.matchesPlayed);
  list.push(stat("أكثر لاعب لعب مباريات", STAT_ICONS["📋"], named(mostMatches), mostMatches ? `${mostMatches.career.matchesPlayed} مباراة` : ""));

  const totalXP = players.reduce((s, p) => s + p.xp + xpForLevel(p.level) * (p.level - 1), 0);
  list.push(stat("إجمالي نقاط الخبرة بالموقع", STAT_ICONS["🧠"], totalXP));

  const avgGoalsPerPlayer = players.length ? (totalGoals / players.length).toFixed(1) : "0";
  list.push(stat("متوسط الأهداف لكل لاعب", STAT_ICONS["⚽"], avgGoalsPerPlayer));

  const drawRate = totalMatches ? Math.round(100 * db.tournaments.reduce((s, t) => s + t.matches.filter(m => m.played && m.homeGoals === m.awayGoals).length, 0) / totalMatches) : 0;
  list.push(stat("نسبة التعادلات", STAT_ICONS["🤝"], `${drawRate}%`));

  const cleanSheetRate = totalMatches ? Math.round(100 * totalCleanSheets / (totalMatches * 2)) : 0;
  list.push(stat("نسبة الشباك النظيفة", STAT_ICONS["🧤"], `${cleanSheetRate}%`));

  const goalfest = db.tournaments.reduce((s, t) => s + t.matches.filter(m => m.played && ((m.homeGoals || 0) + (m.awayGoals || 0)) >= 5).length, 0);
  list.push(stat("مباريات بـ 5 أهداف فأكثر", STAT_ICONS["🎆"], goalfest));

  const cleanTournaments = db.tournaments.filter(t => t.status === "completed").length;
  list.push(stat("بطولات مكتملة بالكامل", STAT_ICONS["🏁"], cleanTournaments));

  const mostLevels = players.reduce((s, p) => s + p.level, 0);
  list.push(stat("مجموع مستويات كل اللاعبين", STAT_ICONS["⭐"], mostLevels));

  return list;
}

function computeTournamentStatistics(t) {
  const standings = computeStandings(t);
  const stat = (label, icon, value, sub) => ({ label, icon, value, sub: sub || "" });
  const list = [];
  const played = t.matches.filter(m => m.played);
  const totalGoals = played.reduce((s, m) => s + (m.homeGoals || 0) + (m.awayGoals || 0), 0);
  list.push(stat("مباريات ملعوبة", STAT_ICONS["📋"], `${played.length}/${t.matches.length}`));
  list.push(stat("إجمالي الأهداف", STAT_ICONS["⚽"], totalGoals));
  list.push(stat("متوسط الأهداف/مباراة", STAT_ICONS["📊"], played.length ? (totalGoals / played.length).toFixed(2) : "0"));
  if (standings.length) {
    const leader = standings[0];
    list.push(stat("المتصدر الحالي", STAT_ICONS["👑"], `${getPlayer(leader.id)?.name || "—"}`, `${leader.pts} نقطة`));
    const bestAtk = standings.slice().sort((a, b) => b.gf - a.gf)[0];
    list.push(stat("أفضل هجوم", STAT_ICONS["🎯"], getPlayer(bestAtk.id)?.name || "—", `${bestAtk.gf} هدف`));
    const bestDef = standings.slice().sort((a, b) => a.ga - b.ga)[0];
    list.push(stat("أفضل دفاع", STAT_ICONS["🛡"], getPlayer(bestDef.id)?.name || "—", `${bestDef.ga} هدف مستقبل`));
  }
  const goalfest = played.filter(m => (m.homeGoals + m.awayGoals) >= 5).length;
  list.push(stat("مباريات حماسية (5+ أهداف)", STAT_ICONS["🎆"], goalfest));
  return list;
}

/* ---------------------------------------------------------------------------
   Head-to-head — every match two specific players have ever played against
   each other, across all tournaments, with aggregate win/draw/loss + goals.
--------------------------------------------------------------------------- */
function computeHeadToHead(playerId1, playerId2) {
  const db = loadDB();
  const p1 = getPlayer(playerId1), p2 = getPlayer(playerId2);
  const meetings = [];

  db.tournaments.forEach(t => {
    t.matches
      .filter(m => m.played && ((m.homeId === playerId1 && m.awayId === playerId2) || (m.homeId === playerId2 && m.awayId === playerId1)))
      .forEach(m => {
        const p1IsHome = m.homeId === playerId1;
        const p1Goals = p1IsHome ? m.homeGoals : m.awayGoals;
        const p2Goals = p1IsHome ? m.awayGoals : m.homeGoals;
        let winnerId = null;
        if (p1Goals > p2Goals) winnerId = playerId1;
        else if (p2Goals > p1Goals) winnerId = playerId2;
        else if (m.penaltyWinner) winnerId = m.penaltyWinner;
        meetings.push({
          tournamentName: t.name, tournamentId: t.id, tournamentLogo: t.logo, leagueId: t.leagueId,
          p1Goals, p2Goals, winnerId, decidedByPenalty: !!m.penaltyWinner && p1Goals === p2Goals,
          stage: m.stage || (t.type === "league" ? "league" : "knockout"),
          date: t.completedAt || t.createdAt,
        });
      });
  });

  meetings.sort((a, b) => b.date - a.date);

  const summary = { totalMeetings: meetings.length, p1Wins: 0, p2Wins: 0, draws: 0, p1Goals: 0, p2Goals: 0 };
  meetings.forEach(m => {
    summary.p1Goals += m.p1Goals;
    summary.p2Goals += m.p2Goals;
    if (m.winnerId === playerId1) summary.p1Wins += 1;
    else if (m.winnerId === playerId2) summary.p2Wins += 1;
    else summary.draws += 1;
  });

  return { p1, p2, meetings, summary };
}

/* ---------------------------------------------------------------------------
   Hall of Fame — persistent all-time rankings & season/tournament champions
--------------------------------------------------------------------------- */
function hallOfFameData() {
  const db = loadDB();
  const champions = db.tournaments
    .filter(t => t.status === "completed" && t.awards && t.awards.champion)
    .map(t => ({ tournament: t.name, logo: t.logo, leagueId: t.leagueId, playerId: t.awards.champion, date: t.completedAt }))
    .sort((a, b) => b.date - a.date);

  const rankings = db.players.slice().sort((a, b) =>
    (b.career.tournamentsWon - a.career.tournamentsWon) ||
    (b.career.goals - a.career.goals) ||
    (b.level - a.level)
  );

  return { champions, rankings };
}

/* ---------------------------------------------------------------------------
   Backup / restore
--------------------------------------------------------------------------- */
function exportBackupJSON() {
  return JSON.stringify(loadDB(), null, 2);
}
function importBackupJSON(json) {
  const parsed = JSON.parse(json);
  if (!parsed || typeof parsed !== "object") throw new Error("ملف غير صالح");
  if (!Array.isArray(parsed.players) || !Array.isArray(parsed.tournaments) || !Array.isArray(parsed.seasons)) {
    throw new Error("الملف مش نسخة احتياطية صحيحة من eFootball Tournament Master");
  }
  if (!parsed.settings) parsed.settings = { theme: "dark", sound: true, effects: true };
  if (!parsed.notifications) parsed.notifications = [];
  _db = parsed;
  saveDB();
}
function resetDatabase() {
  _db = emptyDB();
  saveDB();
}

/* expose */
window.EFTM_DB = {
  LEAGUES, CUPS, TEAMS, teamsFor, findTeam, DEFAULT_THEME, ACHIEVEMENTS, xpForLevel,
  loadDB, saveDB, uid, pushNotification,
  initRemoteSync,
  getFirebaseConfig, setFirebaseConfig, clearFirebaseConfig,
  signInWithGoogle, signOutCloud, getCloudUser, onCloudStatusChange, initCloudSyncIfConfigured, resolveCloudConflict,
  createTournamentGroup, joinTournamentGroup, watchTournamentGroup, getTournamentGroupInfo, leaveTournamentGroup,
  createPlayer, getPlayer, allPlayers, archivePlayer, deletePlayer, tournamentsInvolvingPlayer, addXP, checkAchievements,
  createTournament, duplicateTournament, addLatePlayerToTournament, withdrawPlayerFromTournament, computeRivalryStats, getTournament, ongoingTournaments, completedTournaments, deleteTournament, knockoutWinner,
  tieMatches, tieAggregate, tieWinner,
  recordResult, clearResult, recomputeCareerStatsForTournament, computeStandings, computeGroupStandings, isGroupStageComplete, completeTournament,
  createSeason, getSeason, allSeasons, seasonTournaments, computeSeasonStandings, completeSeason,
  computeGlobalStatistics, computeTournamentStatistics, defaultCupSettings, computeHomeDashboard,
  computeWinProbabilities, ensureMatchPrediction, liveMatchPrediction, computePlayerMuseum, computePlayerCardRating,
  computePlayerPerformanceTimeline,
  hallOfFameData, computeHeadToHead, exportBackupJSON, importBackupJSON, resetDatabase,
  shuffle,
};


