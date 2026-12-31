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

function teamsFor(catalogId) {
  return TEAMS[catalogId] || [];
}

function findTeam(catalogId, teamId) {
  return teamsFor(catalogId).find(t => t.id === teamId) || null;
}

function xpForLevel(level) { return Math.round(100 * Math.pow(level, 1.55)); }

function computePlayerCardRating(p) {
  const c = p.career;
  const winRate = c.matchesPlayed ? c.wins / c.matchesPlayed : 0;
  const goalsPerMatch = c.matchesPlayed ? c.goals / c.matchesPlayed : 0;
  const ovr = 50 + winRate * 25 + Math.min(goalsPerMatch, 3) * 6 + Math.min(p.level, 30) * 0.5 + c.achievements.length * 1.2;
  return Math.max(45, Math.min(99, Math.round(ovr)));
}
