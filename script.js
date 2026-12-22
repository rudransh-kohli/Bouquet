(() => {
  const canvas = document.getElementById("scene");
  const statusText = document.getElementById("statusText");
  const phaseLabel = document.getElementById("phaseLabel");
  const togglePlayBtn = document.getElementById("togglePlay");
  const replayBloomBtn = document.getElementById("replayBloom");
  const toggleModeBtn = document.getElementById("toggleMode");
  const speedSlider = document.getElementById("speedSlider");

  if (!canvas) return;

  // Single readability knob for the 3D bouquet phrases (lower = airier, higher = larger)
  const TEXT_WORLD_HEIGHT = 4.6;
  const GOLDEN_ANGLE = 2.399963229728653;

  const FONT_STACK =
    '"Noto Sans", "Noto Sans Devanagari", "Noto Sans Bengali", "Noto Sans Gurmukhi", ' +
    '"Noto Sans Gujarati", "Noto Sans Tamil", "Noto Sans Telugu", "Noto Sans Kannada", ' +
    '"Noto Sans Malayalam", "Noto Sans Oriya", "Noto Sans Sinhala", "Noto Sans Arabic", ' +
    '"Noto Sans Hebrew", "Noto Sans Thai", "Noto Sans Lao", "Noto Sans Myanmar", ' +
    '"Noto Sans Khmer", "Noto Sans Tibetan", "Noto Sans Georgian", "Noto Sans Armenian", ' +
    '"Noto Sans Ethiopic", "Noto Sans Cherokee", "Noto Sans Canadian Aboriginal", ' +
    '"Noto Sans Tifinagh", "Noto Sans Ol Chiki", "Noto Sans NKo", ' +
    '"Noto Sans SC", "Noto Sans TC", "Noto Sans JP", "Noto Sans KR", sans-serif';

  // Starter pool — auto-replaced by all 249 entries from languages.json when loaded
  let phrases = [
    "I love you", "Te amo", "Je t'aime", "Ich liebe dich", "Ti amo", "Eu te amo",
    "Я тебя люблю", "Я тебе кохаю", "Σ' αγαπώ", "Rwy'n dy garu di", "Maite zaitut",
    "Я цябе кахаю", "Обичам те", "Kocham cię", "Te iubesc", "Miluji tě", "Ľúbim Ťa",
    "Ljubim te", "Volim te", "Волим те", "Të dua", "Ek het jou lief", "Ik hou van jou",
    "Jeg elsker dig", "Minä rakastan sinua", "Ég elska þig", "Inħobbok",
    "Ma armastan sind", "Es tevi miilu", "Tave myliu", "Szeretlek", "T'estimo",
    "Ech hunn dech gär", "Tha gaol agam ort", "Gráím thú", "Ta graih aym ort",
    "Ti tengu caru", "Ámote", "Ik hald fan dy", "मैं तुमसे प्यार करता हूँ",
    "ਮੈਂ ਤੁਹਾਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ", "હું તને પ્રેમ કરુ છું", "நான் உன்னை நேசிக்கிறேன்",
    "म तिमीलाई माया गर्छु", "हम तोसे प्यार करीला", "Ami tomake bhalobashi",
    "Moi tumak val pau", "Me tula prem karto", "Naanu ninna preetisuttene",
    "Njan ninne premikunnu", "Nenu ninnu premistunnanu", "Hom ahaan sei pyaar karey chhi",
    "Tu magel moga cho", "Maa tokhe pyar kendo ahyan", "Mu tumaku bhala paye",
    "Aina nangbu nunshi", "Mai aap say pyaar karta hoo", "我爱你", "我愛你",
    "愛してる", "사랑해", "ผมรักคุณ", "Anh yêu em", "မင်းကိုချစ်တယ်",
    "ខ្ញុំស្រលាញ់អ្នក", "ང་ཁྱོད་ལ་དགའ།", "Saya cinta padamu", "Saya sayang kamu",
    "Mahal kita", "Gi gugma kita", "Ay-ayatenka", "Kuv hlub koj", "Aku tresnasliramu",
    "Namumutan ta ka", "Palangga ko ikaw", "Kaluguran daka", "Inaru taka", "Te sakam",
    "أحبك", "אני אוהב אותך", "دوستت دارم", "زه ستا سره مینه لرم", "Seni seviyorum",
    "Ես քեզ սիրում եմ", "მიყვარხარ", "Men seni severam", "Men seni sevaman",
    "Ji te hez dikîm", "Nakupenda", "እወድሻለሁ", "Mo nifẹ rẹ", "A hụrụ m gị n'anya",
    "Ndiyakuthanda", "Waan ku jeclahay", "Ina sonki", "Ndinokuda", "Ndimakukonda",
    "M'bi fe", "Aheri", "Ke a o rata", "Ke a go rata", "Ngiyakutsandza",
    "Aloha wau iā ʻoe", "Aroha ana ahau ki a koe", "Oute alofa ia te 'oe",
    "'Oku ou 'ofa 'ia koe", "Mi lavim yu", "Ua here vau ia oe", "ᎬᎨᏳᎢ",
    "ᓇᒡᓕᒋᕙᒋᑦ", "Ayóó'ánííníshní", "Kuyaykim", "Rohayhu", "Ni mits neki",
    "Mi amas vin", "Ikh hob dikh", "Aharen kalaa dhekeh loabivey", "Mama oyāṭa ādareyi"
  ];
  let langCountLabel = `${phrases.length} starter languages`;

  // Exact index & atlas rect of the English phrase "I love you" for the background sign
  let engLangIdx = 0;
  let engRect = [0, 0, 100];
  let engAspect = 4.2;
  let atlasRowHRef = 42;
  let atlasSizeRef = [4096, 1024];
  let atlasReady = false;

  function ensureEnglishIndex() {
    let idx = phrases.findIndex((p) => p.trim().toLowerCase() === "i love you");
    if (idx < 0) {
      phrases.push("I love you");
      idx = phrases.length - 1;
    }
    engLangIdx = idx;
  }
  ensureEnglishIndex();

  // WebGL2 initialization
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    powerPreference: "high-performance"
  });

  if (!gl) {
    if (statusText) {
      statusText.textContent = "WebGL2 is required — please open in a modern browser (Chrome, Edge, Firefox, or Safari 15+).";
    }
    return;
  }

  // Deterministic PRNG
  let seed = 42026;
  function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function hexToVec3(hex) {
    const h = hex.slice(1);
    return [
      parseInt(h.slice(0, 2), 16) / 255,
      parseInt(h.slice(2, 4), 16) / 255,
      parseInt(h.slice(4, 6), 16) / 255
    ];
  }

  function smoothstep(x) {
    const t = Math.max(0, Math.min(1, x));
    return t * t * (3 - 2 * t);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      0.5 *
      (2 * p1 +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
    );
  }
  function norm3(x, y, z) {
    const len = Math.hypot(x, y, z) || 1;
    return [x / len, y / len, z / len];
  }
  function cross3(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }
  function buildBasis(aim, roll) {
    const up = norm3(aim[0], aim[1], aim[2]);
    const ref = Math.abs(up[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const c1 = cross3(up, ref);
    const bx0 = norm3(c1[0], c1[1], c1[2]);
    const bz0 = cross3(bx0, up);
    const cr = Math.cos(roll), sr = Math.sin(roll);
    return {
      up,
      bx: [bx0[0] * cr + bz0[0] * sr, bx0[1] * cr + bz0[1] * sr, bx0[2] * cr + bz0[2] * sr],
      bz: [bz0[0] * cr - bx0[0] * sr, bz0[1] * cr - bx0[1] * sr, bz0[2] * cr - bx0[2] * sr]
    };
  }

  // Lifted legible palettes for all 10 flowers (rich 3D shading while every word stays crisp on black)
  const PALETTES = {
    pink: {
      colors: ["#a82862", "#e83b84", "#ff77b5", "#ffd1e8", "#ffd46e"].map(hexToVec3),
      bias: [0.95, 1.0, 1.04, 1.08, 1.15]
    },
    pink2: {
      colors: ["#911858", "#d6287d", "#ff69b0", "#ffcce8", "#ffd970"].map(hexToVec3),
      bias: [0.97, 1.02, 1.06, 1.08, 1.15]
    },
    red: {
      colors: ["#9e1c2b", "#d92738", "#ff5e66", "#ffc8c4", "#ffd166"].map(hexToVec3),
      bias: [1.02, 1.06, 1.08, 1.08, 1.15]
    },
    red2: {
      colors: ["#8a0e22", "#c9182b", "#f54251", "#ffbdbd", "#ffd166"].map(hexToVec3),
      bias: [1.03, 1.07, 1.09, 1.09, 1.15]
    },
    orange: {
      colors: ["#b33c06", "#f06514", "#ff9c38", "#ffe2b3", "#ffe97a"].map(hexToVec3),
      bias: [0.98, 1.01, 1.04, 1.04, 1.14]
    },
    yellow: {
      colors: ["#a66308", "#e89d14", "#ffd242", "#fff6c7", "#ff9638"].map(hexToVec3),
      bias: [0.96, 0.98, 0.98, 0.96, 1.12]
    },
    white: {
      colors: ["#6d7c9c", "#aab8d4", "#dee6f7", "#ffffff", "#ffe47a"].map(hexToVec3),
      bias: [0.90, 0.90, 0.92, 0.96, 1.12]
    },
    blue: {
      colors: ["#1e45a8", "#3278f0", "#6eb4ff", "#dbf0ff", "#ffe587"].map(hexToVec3),
      bias: [1.02, 1.06, 1.08, 1.08, 1.15]
    },
    indigo: {
      colors: ["#2d268c", "#504ae6", "#878eff", "#dce0ff", "#ffe58c"].map(hexToVec3),
      bias: [1.04, 1.08, 1.10, 1.08, 1.15]
    },
    purple: {
      colors: ["#521e94", "#8a3cd9", "#be7dff", "#eedbff", "#ffe082"].map(hexToVec3),
      bias: [1.02, 1.06, 1.09, 1.08, 1.15]
    },
    green: {
      colors: ["#246e38", "#3ca85a", "#78e089", "#9ef7ad", "#78e089"].map(hexToVec3),
      bias: [1.0, 1.04, 1.08, 1.08, 1.08]
    },
    ribbon: {
      colors: ["#d19880", "#f7dfd0", "#fff3eb", "#fff3eb", "#fff3eb"].map(hexToVec3),
      bias: [1.04, 1.08, 1.08, 1.08, 1.08]
    }
  };

  // Balanced 10-flower dome bouquet (all pairwise head distances >= 220 units, same-color pairs separated)
  const BOUQUET_SPEC = [
    {
      name: "Yellow",
      palette: PALETTES.yellow,
      head: [-145, 178, -135],
      aim: [-0.28, 0.92, -0.26],
      scale: 0.47,
      roll: 0.85,
      bloomOffset: 0.032,
      introOrder: 0,
      waist: [-14, -334, -14],
      tail: [16, -518, 22],
      windPhase: 3.1
    },
    {
      name: "Purple",
      palette: PALETTES.purple,
      head: [105, 188, -185],
      aim: [0.18, 0.91, -0.37],
      scale: 0.47,
      roll: -0.45,
      bloomOffset: 0.018,
      introOrder: 1,
      waist: [10, -334, -20],
      tail: [-20, -520, 28],
      windPhase: 5.0
    },
    {
      name: "Pink",
      palette: PALETTES.pink,
      head: [22, 110, 58],
      aim: [0.14, 0.94, 0.30],
      scale: 0.52,
      roll: 0.08,
      bloomOffset: 0.0,
      introOrder: 2,
      waist: [4, -335, 8],
      tail: [-12, -522, -18],
      windPhase: 0.0
    },
    {
      name: "Orange",
      palette: PALETTES.orange,
      head: [305, 92, -62],
      aim: [0.60, 0.78, -0.15],
      scale: 0.46,
      roll: -0.78,
      bloomOffset: -0.022,
      introOrder: 3,
      waist: [26, -334, -6],
      tail: [-36, -516, 18],
      windPhase: 1.9
    },
    {
      name: "Red",
      palette: PALETTES.red,
      head: [-162, 34, 152],
      aim: [-0.42, 0.74, 0.52],
      scale: 0.47,
      roll: 0.48,
      bloomOffset: -0.028,
      introOrder: 4,
      waist: [-18, -336, 18],
      tail: [38, -512, -32],
      windPhase: 1.4
    },
    {
      name: "Indigo",
      palette: PALETTES.indigo,
      head: [-312, 26, -68],
      aim: [-0.66, 0.72, -0.20],
      scale: 0.45,
      roll: 1.15,
      bloomOffset: 0.026,
      introOrder: 5,
      waist: [-26, -334, -8],
      tail: [42, -515, 22],
      windPhase: 3.9
    },
    {
      name: "Blue",
      palette: PALETTES.blue,
      head: [265, -36, -242],
      aim: [0.68, 0.52, -0.52],
      scale: 0.45,
      roll: -1.12,
      bloomOffset: 0.02,
      introOrder: 6,
      waist: [18, -334, -22],
      tail: [-44, -518, 30],
      windPhase: 4.5
    },
    {
      name: "Ruby Red",
      palette: PALETTES.red2,
      head: [268, -42, 138],
      aim: [0.66, 0.56, 0.50],
      scale: 0.46,
      roll: -0.55,
      bloomOffset: -0.015,
      introOrder: 7,
      waist: [22, -336, 16],
      tail: [-30, -514, -34],
      windPhase: 2.7
    },
    {
      name: "White",
      palette: PALETTES.white,
      head: [58, -58, 245],
      aim: [0.16, 0.56, 0.81],
      scale: 0.45,
      roll: -0.34,
      bloomOffset: -0.036,
      introOrder: 8,
      waist: [6, -336, 22],
      tail: [-12, -510, -42],
      windPhase: 2.3
    },
    {
      name: "Rose Pink",
      palette: PALETTES.pink2,
      head: [-162, -65, -238],
      aim: [-0.46, 0.54, -0.70],
      scale: 0.46,
      roll: 0.72,
      bloomOffset: 0.014,
      introOrder: 9,
      waist: [-16, -334, -22],
      tail: [30, -516, 36],
      windPhase: 0.8
    }
  ];

  // Dynamic builder ensures exact count with zero clipping or rounding drift
  const uvArr = [];
  const toneDirArr = [];
  const parts = [];
  let cursor = 0;

  function pushPt(u, v, tone, dirOrFil) {
    uvArr.push(u, v);
    toneDirArr.push(tone, dirOrFil);
    cursor++;
  }

  // Clean non-overlapping petal layout: rims + midrib + staggered longitudinal veins + gap-placed cross arches
  function fillPetalClean(rimCount, midCount, longTracks, perLong, crossStations, crossVs) {
    const start = cursor;

    for (let k = 0; k < rimCount; k++) {
      const u = (k + 0.5) / rimCount;
      pushPt(u, -1.0, u < 0.16 ? 1 : 2, 0);
    }
    for (let k = 0; k < rimCount; k++) {
      const u = (k + 0.5) / rimCount;
      pushPt(u, 1.0, u < 0.16 ? 1 : 2, 0);
    }
    for (let k = 0; k < midCount; k++) {
      const u = (k + 0.5) / midCount;
      pushPt(u, 0.0, u > 0.22 ? 2 : 1, 0);
    }
    for (let s = 0; s < longTracks.length; s++) {
      const vTrack = longTracks[s];
      const stagger = (s % 2) * 0.42;
      for (let k = 0; k < perLong; k++) {
        const u = Math.min(0.95, Math.max(0.08, (k + 0.35 + stagger) / (perLong + 0.25)));
        pushPt(u, vTrack, u < 0.24 ? 0 : (u > 0.78 ? 2 : 1), 0);
      }
    }
    for (let c = 0; c < crossStations.length; c++) {
      const u = crossStations[c];
      for (let j = 0; j < crossVs.length; j++) {
        pushPt(u, crossVs[j], u > 0.65 ? 2 : 1, 1);
      }
    }

    return { start, count: cursor - start };
  }

  const PETAL_TYPE_ID = { rose: 0, tulip: 1, lotus: 2, jasmine: 3, sepal: 4 };
  const INTRO_DURATION = 5.8;
  const HOLD_DURATION = 0.7;
  const BLOOM_START_T = INTRO_DURATION + HOLD_DURATION; // 6.5s
  const BLOOM_DURATION = 14.0;
  const TOUR_DURATION = 90.0;

  const flowers = BOUQUET_SPEC.map((spec, fi) => {
    seed = 42026 + fi * 7919;
    const basis = buildBasis(spec.aim, spec.roll);
    const introDelay = spec.introOrder * 0.13;

    const flower = {
      ...spec,
      idx: fi,
      basis,
      introDelay,
      curHead: spec.head.slice(),
      curBloom: 0,
      calyxSwell: 0.84,
      stamenWake: 0,
      leafLift: 0,
      stemP0: [0, 0, 0],
      stemP1: [0, 0, 0],
      stemP2: [spec.waist[0], spec.waist[1] + 92, spec.waist[2]],
      stemP3: spec.waist.slice(),
      stemTail: spec.tail.slice()
    };

    const addPetal = (cfg) => {
      const { start, count } = fillPetalClean(
        cfg.rimCount, cfg.midCount, cfg.longTracks, cfg.perLong,
        cfg.crossStations, cfg.crossVs
      );
      parts.push({
        kind: 0,
        flower,
        typeId: PETAL_TYPE_ID[cfg.type],
        layer: cfg.layer,
        petalA: [cfg.angle, cfg.rBase, cfg.yBase, cfg.len],
        petalB: [cfg.width, cfg.scaleClosed, cfg.closedTilt, cfg.openTilt],
        petalC: [cfg.cupClosed, cfg.cupOpen, cfg.tipReflex, cfg.twistClosed],
        petalD: [cfg.twistDir, cfg.ruffleAmp, cfg.ruffleFreq, cfg.rufflePhase],
        petalE: [cfg.asymSkew, cfg.bloomStart, cfg.bloomEnd, cfg.corkscrew || 0],
        palette: cfg.layer === 4 ? PALETTES.green : spec.palette,
        sortAnchorLocal: [
          Math.cos(cfg.angle) * (cfg.rBase + cfg.len * 0.45) * spec.scale,
          cfg.yBase * spec.scale,
          Math.sin(cfg.angle) * (cfg.rBase + cfg.len * 0.45) * spec.scale
        ],
        start,
        count,
        cz: 0
      });
    };

    // 1) Rose core: 24 spiral petals
    for (let i = 0; i < 24; i++) {
      const f = i / 23;
      const jitter = (rand() - 0.5) * 0.05;
      addPetal({
        type: "rose", layer: 0,
        angle: i * GOLDEN_ANGLE + (rand() - 0.5) * 0.05,
        rBase: 7 + f * 18, yBase: 16 - f * 6,
        len: (94 + f * 78) * (0.94 + rand() * 0.12),
        width: (50 + f * 44) * (0.93 + rand() * 0.13),
        scaleClosed: 0.72 + f * 0.05,
        closedTilt: 0.03 + f * 0.12,
        openTilt: 0.17 + f * 0.53 + (rand() - 0.5) * 0.05,
        cupClosed: -0.35 - f * 0.08, cupOpen: 0.17 + f * 0.35,
        tipReflex: 0.35 + f * 0.24,
        twistClosed: 0.58 - f * 0.13, twistDir: 1,
        ruffleAmp: 2.1 + f * 3.2, ruffleFreq: 3.4 + rand() * 2.2, rufflePhase: rand() * Math.PI * 2,
        asymSkew: (rand() - 0.5) * 4.5,
        bloomStart: Math.max(0.42, 0.46 + (1 - f) * 0.25 + jitter * 0.35),
        bloomEnd: Math.min(0.99, 0.74 + (1 - f) * 0.23 + jitter * 0.25),
        rimCount: 5, midCount: 4,
        longTracks: [-0.50, 0.50], perLong: 4,
        crossStations: [0.36, 0.78], crossVs: [-0.26, 0.26]
      });
    }

    // 2A) Tulip inner whorl: 5 petals
    for (let i = 0; i < 5; i++) {
      const seq = ((i * 2) % 5) / 5;
      addPetal({
        type: "tulip", layer: 1,
        angle: (i / 5) * Math.PI * 2 + 0.09 + (rand() - 0.5) * 0.05,
        rBase: 22, yBase: 8 + (rand() - 0.5) * 2,
        len: 202 * (0.95 + rand() * 0.10), width: 100 * (0.94 + rand() * 0.12),
        scaleClosed: 0.76, closedTilt: 0.10 + (rand() - 0.5) * 0.02, openTilt: 0.54 + (rand() - 0.5) * 0.07,
        cupClosed: -0.37, cupOpen: -0.05 + (rand() - 0.5) * 0.05,
        tipReflex: 0.22 + rand() * 0.12, twistClosed: 0.36, twistDir: 1,
        ruffleAmp: 1.9 + rand() * 1.6, ruffleFreq: 3.0 + rand() * 1.4, rufflePhase: rand() * Math.PI * 2,
        asymSkew: (rand() - 0.5) * 5.0,
        bloomStart: 0.34 + seq * 0.11, bloomEnd: 0.68 + seq * 0.11,
        rimCount: 7, midCount: 6,
        longTracks: [-0.70, -0.36, 0.36, 0.70], perLong: 5,
        crossStations: [0.38, 0.76], crossVs: [-0.53, 0.53]
      });
    }

    // 2B) Tulip outer whorl: 6 petals
    for (let i = 0; i < 6; i++) {
      const seq = ((i * 3 + 1) % 6) / 6;
      addPetal({
        type: "tulip", layer: 1,
        angle: (i / 6) * Math.PI * 2 + 0.42 + (rand() - 0.5) * 0.05,
        rBase: 25, yBase: 5 + (rand() - 0.5) * 2,
        len: 214 * (0.95 + rand() * 0.10), width: 106 * (0.94 + rand() * 0.12),
        scaleClosed: 0.77, closedTilt: 0.13 + (rand() - 0.5) * 0.02, openTilt: 0.72 + (rand() - 0.5) * 0.08,
        cupClosed: -0.35, cupOpen: 0.03 + (rand() - 0.5) * 0.05,
        tipReflex: 0.26 + rand() * 0.13, twistClosed: 0.32, twistDir: -1,
        ruffleAmp: 2.1 + rand() * 1.8, ruffleFreq: 3.2 + rand() * 1.5, rufflePhase: rand() * Math.PI * 2,
        asymSkew: (rand() - 0.5) * 5.6,
        bloomStart: 0.27 + seq * 0.12, bloomEnd: 0.61 + seq * 0.12,
        rimCount: 8, midCount: 6,
        longTracks: [-0.70, -0.36, 0.36, 0.70], perLong: 5,
        crossStations: [0.38, 0.76], crossVs: [-0.53, 0.53]
      });
    }

    // 3A) Lotus upper tier: 8 petals
    for (let i = 0; i < 8; i++) {
      const seq = ((i * 3) % 8) / 8;
      addPetal({
        type: "lotus", layer: 2,
        angle: (i / 8) * Math.PI * 2 + 0.18 + (rand() - 0.5) * 0.04,
        rBase: 28, yBase: 4 + (rand() - 0.5) * 1.8,
        len: 224 * (0.95 + rand() * 0.10), width: 92 * (0.94 + rand() * 0.13),
        scaleClosed: 0.77, closedTilt: 0.14 + (rand() - 0.5) * 0.02, openTilt: 1.00 + (rand() - 0.5) * 0.08,
        cupClosed: -0.34, cupOpen: 0.19 + (rand() - 0.5) * 0.06,
        tipReflex: 0.28 + rand() * 0.13, twistClosed: 0.28, twistDir: 1,
        ruffleAmp: 2.8 + rand() * 2.0, ruffleFreq: 3.8 + rand() * 1.8, rufflePhase: rand() * Math.PI * 2,
        asymSkew: (rand() - 0.5) * 5.6,
        bloomStart: 0.20 + seq * 0.12, bloomEnd: 0.55 + seq * 0.12,
        rimCount: 8, midCount: 7,
        longTracks: [-0.70, -0.36, 0.36, 0.70], perLong: 5,
        crossStations: [0.38, 0.76], crossVs: [-0.53, 0.53]
      });
    }

    // 3B) Lotus lower tier: 8 petals
    for (let i = 0; i < 8; i++) {
      const seq = ((i * 3 + 2) % 8) / 8;
      addPetal({
        type: "lotus", layer: 2,
        angle: (i / 8) * Math.PI * 2 + 0.57 + (rand() - 0.5) * 0.04,
        rBase: 30, yBase: 1 + (rand() - 0.5) * 1.8,
        len: 240 * (0.95 + rand() * 0.10), width: 96 * (0.94 + rand() * 0.13),
        scaleClosed: 0.78, closedTilt: 0.17 + (rand() - 0.5) * 0.02, openTilt: 1.24 + (rand() - 0.5) * 0.09,
        cupClosed: -0.33, cupOpen: 0.29 + (rand() - 0.5) * 0.07,
        tipReflex: 0.34 + rand() * 0.15, twistClosed: 0.24, twistDir: -1,
        ruffleAmp: 3.0 + rand() * 2.2, ruffleFreq: 4.0 + rand() * 2.0, rufflePhase: rand() * Math.PI * 2,
        asymSkew: (rand() - 0.5) * 6.0,
        bloomStart: 0.14 + seq * 0.11, bloomEnd: 0.49 + seq * 0.11,
        rimCount: 9, midCount: 7,
        longTracks: [-0.70, -0.36, 0.36, 0.70], perLong: 6,
        crossStations: [0.38, 0.76], crossVs: [-0.53, 0.53]
      });
    }

    // 4) Jasmine star halo: 12 petals
    for (let i = 0; i < 12; i++) {
      const seq = ((i * 5) % 12) / 12;
      addPetal({
        type: "jasmine", layer: 3,
        angle: (i / 12) * Math.PI * 2 + 0.11 + (rand() - 0.5) * 0.04,
        rBase: 33, yBase: -1,
        len: 258 * (0.95 + rand() * 0.10), width: 44 * (0.94 + rand() * 0.12),
        scaleClosed: 0.80, closedTilt: 0.19, openTilt: 1.49 + (rand() - 0.5) * 0.10,
        cupClosed: -0.30, cupOpen: 0.33 + (rand() - 0.5) * 0.06,
        tipReflex: 0.39 + rand() * 0.17, twistClosed: 0.22, twistDir: i % 2 === 0 ? 1 : -1,
        ruffleAmp: 1.4 + rand() * 1.1, ruffleFreq: 3.0 + rand() * 1.1, rufflePhase: rand() * Math.PI * 2,
        asymSkew: (rand() - 0.5) * 4.4,
        bloomStart: 0.08 + seq * 0.10, bloomEnd: 0.40 + seq * 0.10,
        rimCount: 9, midCount: 7,
        longTracks: [-0.48, 0.48], perLong: 5,
        crossStations: [], crossVs: []
      });
    }

    // 5) Green curling sepals: 8 petals
    for (let i = 0; i < 8; i++) {
      const seq = ((i * 3) % 8) / 8;
      addPetal({
        type: "sepal", layer: 4,
        angle: (i / 8) * Math.PI * 2 + 0.24 + (rand() - 0.5) * 0.04,
        rBase: 36, yBase: -6,
        len: 142 * (0.95 + rand() * 0.10), width: 46 * (0.93 + rand() * 0.12),
        scaleClosed: 0.88, closedTilt: 0.24, openTilt: 2.08 + (rand() - 0.5) * 0.12,
        cupClosed: -0.45, cupOpen: 0.56 + rand() * 0.16,
        tipReflex: 0.72 + rand() * 0.22,
        corkscrew: (i % 2 === 0 ? 1 : -1) * (0.20 + rand() * 0.12),
        twistClosed: 0.15, twistDir: -1,
        ruffleAmp: 1.2, ruffleFreq: 2.4, rufflePhase: rand() * Math.PI * 2,
        asymSkew: (rand() - 0.5) * 3.6,
        bloomStart: 0.00 + seq * 0.09, bloomEnd: 0.28 + seq * 0.10,
        rimCount: 5, midCount: 4,
        longTracks: [-0.48, 0.48], perLong: 3,
        crossStations: [], crossVs: []
      });
    }

    // 6) Calyx collar
    {
      const start = cursor;
      for (let r = 0; r < 4; r++) {
        const t = (r + 0.5) / 4;
        for (let k = 0; k < 6; k++) {
          pushPt(t, ((k + (r % 2) * 0.5) / 6) * Math.PI * 2, t > 0.7 ? 2 : (t > 0.35 ? 1 : 0), 1);
        }
      }
      for (let rib = 0; rib < 6; rib++) {
        const ang = (rib / 6) * Math.PI * 2;
        pushPt(0.28, ang, 1, 0);
        pushPt(0.76, ang, 2, 0);
      }
      parts.push({ kind: 1, flower, palette: PALETTES.green, start, count: cursor - start, cz: 0 });
    }

    // 7) Helical green stem
    {
      const start = cursor;
      for (let st = 0; st < 3; st++) {
        const baseA = (st / 3) * Math.PI * 2;
        for (let k = 0; k < 34; k++) {
          const t = Math.min(0.99, Math.max(0.01, (k + (st / 3)) / 34));
          pushPt(t, baseA + t * 14.0, st === 0 ? 2 : (st === 1 ? 1 : 0), 0);
        }
      }
      const ringTs = [0.06, 0.77, 0.96];
      for (let r = 0; r < ringTs.length; r++) {
        for (let k = 0; k < 4; k++) {
          pushPt(ringTs[r], (k / 4) * Math.PI * 2, r === 0 ? 2 : 1, 1);
        }
      }
      parts.push({ kind: 2, flower, palette: PALETTES.green, start, count: cursor - start, cz: 0 });
    }

    // 8) Three veined stem leaves
    const leafDefs = [
      { stemT: 0.28, yaw: 0.55 + fi * 1.15, len: 112, width: 42 },
      { stemT: 0.46, yaw: -1.65 + fi * 1.25, len: 122, width: 46 },
      { stemT: 0.64, yaw: 2.58 + fi * 1.05, len: 100, width: 38 }
    ];
    for (let li = 0; li < leafDefs.length; li++) {
      const ld = leafDefs[li];
      const start = cursor;
      const rails = [-1.0, 1.0, 0.0];
      for (let ri = 0; ri < 3; ri++) {
        for (let k = 0; k < 4; k++) {
          pushPt(0.12 + (k / 3) * 0.80, rails[ri], 2, 0);
        }
      }
      for (const vt of [-0.50, 0.50]) {
        for (let k = 0; k < 3; k++) {
          pushPt(0.25 + k * 0.27, vt, 1, 0);
        }
      }
      for (const [lu, lv] of [[0.38, -0.28], [0.38, 0.28], [0.68, -0.28], [0.68, 0.28]]) {
        pushPt(lu, lv, 1, 1);
      }
      parts.push({
        kind: 3,
        flower,
        leafParams: [ld.stemT, ld.yaw, ld.len, ld.width],
        palette: PALETTES.green,
        start,
        count: cursor - start,
        cz: 0
      });
    }

    // 9) Stamen crown
    {
      const start = cursor;
      for (let f = 0; f < 32; f++) {
        const ang = f * GOLDEN_ANGLE;
        pushPt(0.24, ang, 0, f);
        pushPt(0.60, ang, 2, f);
        pushPt(0.96, ang, 3, f);
      }
      parts.push({ kind: 4, flower, palette: spec.palette, start, count: cursor - start, cz: 0 });
    }

    return flower;
  });

  // 10) Wider champagne satin waist ribbon, twin bow loops & trailing streamers for 10 stems
  {
    const rStart = cursor;
    for (let b = 0; b < 4; b++) {
      const yFrac = b / 3;
      for (let k = 0; k < 16; k++) {
        pushPt(yFrac, ((k + (b % 2) * 0.5) / 16) * Math.PI * 2, b === 0 || b === 3 ? 1 : 0, 1);
      }
    }
    parts.push({ kind: 5, flower: null, palette: PALETTES.ribbon, start: rStart, count: cursor - rStart, cz: 0 });

    const addRibbonStrand = (pts, numStrands, ptsPerStrand, spreadY, isBow, phase) => {
      const start = cursor;
      for (let s = 0; s < numStrands; s++) {
        const v = numStrands === 1 ? 0 : (s / (numStrands - 1)) * 2 - 1;
        const isEdge = s === 0 || s === numStrands - 1;
        const stagger = (s % 2) * 0.4;
        for (let k = 0; k < ptsPerStrand; k++) {
          const u = Math.min(0.98, Math.max(0.02, (k + 0.35 + stagger) / (ptsPerStrand + 0.2)));
          pushPt(u, v, isEdge ? 1 : 0, 0);
        }
      }
      const padded = pts.slice();
      while (padded.length < 5) padded.push(pts[pts.length - 1]);
      parts.push({
        kind: 6,
        flower: null,
        palette: PALETTES.ribbon,
        ribPts: padded,
        ribCount: pts.length,
        ribSpread: spreadY,
        ribIsBow: isBow ? 1 : 0,
        ribPhase: phase,
        start,
        count: cursor - start,
        cz: 0
      });
    };

    addRibbonStrand([[-4, -334, 37], [-46, -306, 54], [-98, -322, 46], [-72, -356, 40], [-4, -340, 37]], 3, 12, 11, true, 0);
    addRibbonStrand([[4, -334, 37], [46, -306, 54], [98, -322, 46], [72, -356, 40], [4, -340, 37]], 3, 12, 11, true, 1);
    addRibbonStrand([[-4, -340, 37], [-28, -386, 44], [-52, -438, 48], [-36, -490, 42]], 3, 12, 7.5, false, 2);
    addRibbonStrand([[4, -340, 37], [28, -390, 44], [54, -446, 48], [38, -496, 40]], 3, 12, 7.5, false, 3);
  }

  const TOTAL_TEXTS = cursor;
  const pUV = new Float32Array(uvArr);
  const pToneDir = new Uint8Array(toneDirArr);
  const pLang = new Uint16Array(TOTAL_TEXTS);

  function reassignLanguages() {
    const n = phrases.length;
    const perm = new Uint16Array(n);
    for (let i = 0; i < n; i++) perm[i] = i;
    seed = 90210;
    for (let i = n - 1; i > 0; i--) {
      const j = (rand() * (i + 1)) | 0;
      const tmp = perm[i];
      perm[i] = perm[j];
      perm[j] = tmp;
    }
    for (let i = 0; i < TOTAL_TEXTS; i++) {
      const cycle = (i / n) | 0;
      pLang[i] = perm[(i + cycle * 37) % n];
    }
  }
  reassignLanguages();

  // =========================================================================
  // SHADER 1: Background English-only "I LOVE U PRISHA" / "28-DEC" sign
  // =========================================================================
  const BG_VERT_SRC = `#version 300 es
  precision highp float;

  layout(location = 0) in vec2 aCorner;
  layout(location = 1) in vec2 aBgPos;
  layout(location = 2) in vec3 aBgSizeAng; // wPx, hPx, angleRad
  layout(location = 3) in vec4 aBgColor;   // r, g, b, alpha
  layout(location = 4) in float aBgPhase;  // 0..1 reveal order

  uniform vec2 uViewport;
  uniform vec4 uEngRect;   // ax, ay, aw, 0
  uniform vec2 uAtlasSize;
  uniform float uAtlasRowH;
  uniform float uIntroTime;
  uniform float uTime;

  out vec2 vTexUV;
  out vec4 vBgColor;

  float smooth01(float x) {
    float t = clamp(x, 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  void main() {
    float front = uIntroTime / 2.2;
    float reveal = smooth01((front - aBgPhase * 0.85) * 4.5);
    if (reveal <= 0.002) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vTexUV = vec2(0.0);
      vBgColor = vec4(0.0);
      return;
    }
    float shimmer = front < 1.35 ? exp(-max(0.0, front - aBgPhase * 0.85) * 5.0) : 0.0;
    float pulse = 0.94 + 0.06 * sin(uTime * 1.45 + aBgPhase * 6.28318);

    float c = cos(aBgSizeAng.z);
    float s = sin(aBgSizeAng.z);
    vec2 local = aCorner * aBgSizeAng.xy * (1.0 + shimmer * 0.16);
    vec2 rot = vec2(local.x * c - local.y * s, local.x * s + local.y * c);
    vec2 ndc = (aBgPos + rot) / (uViewport * 0.5);

    gl_Position = vec4(ndc, 0.0, 1.0);
    vTexUV = vec2(
      (uEngRect.x + (aCorner.x + 0.5) * uEngRect.z) / uAtlasSize.x,
      (uEngRect.y + (0.5 - aCorner.y) * uAtlasRowH) / uAtlasSize.y
    );
    vBgColor = vec4(
      aBgColor.rgb * (1.0 + shimmer * 0.25),
      clamp(aBgColor.a * reveal * pulse, 0.0, 1.0)
    );
  }
  `;

  const BG_FRAG_SRC = `#version 300 es
  precision highp float;

  uniform sampler2D uAtlas;
  in vec2 vTexUV;
  in vec4 vBgColor;
  out vec4 fragColor;

  void main() {
    float a = texture(uAtlas, vTexUV).a * vBgColor.a;
    if (a < 0.015) discard;
    fragColor = vec4(vBgColor.rgb, a);
  }
  `;

  // =========================================================================
  // SHADER 2: 3D Multilingual Bouquet
  // =========================================================================
  const VERT_SRC = `#version 300 es
  precision highp float;

  layout(location = 0) in vec2 aCorner;
  layout(location = 1) in vec2 aUV;
  layout(location = 2) in vec2 aToneDir;
  layout(location = 3) in float aLang;

  uniform vec2 uViewport;
  uniform float uFov;
  uniform float uTextWorldH;
  uniform vec3 uCamPos;
  uniform vec3 uCamFwd;
  uniform vec3 uCamRight;
  uniform vec3 uCamUp;
  uniform vec3 uLightDir;

  uniform sampler2D uRects;
  uniform vec2 uAtlasSize;
  uniform float uAtlasRowH;
  uniform float uLangCount;

  uniform float uWindTime;
  uniform float uFocusZ;
  uniform float uFocusRange;
  uniform float uZoomBoost;
  uniform float uIntroTime;
  uniform float uGlobalBloom;

  uniform int uKind;
  uniform vec3 uHead;
  uniform vec3 uBx;
  uniform vec3 uUp;
  uniform vec3 uBz;
  uniform float uScale;
  uniform float uWindPhase;
  uniform float uFlowerBloom;
  uniform float uCalyxSwell;
  uniform float uStamenWake;
  uniform float uLeafLift;
  uniform float uIntroDelay;

  uniform vec3 uColor0;
  uniform vec3 uColor1;
  uniform vec3 uColor2;
  uniform vec3 uColor3;
  uniform vec3 uColor4;
  uniform vec4 uAlphaBias0;
  uniform float uAlphaBias4;

  uniform int uPetalType;
  uniform int uPetalLayer;
  uniform vec4 uPetalA;
  uniform vec4 uPetalB;
  uniform vec4 uPetalC;
  uniform vec4 uPetalD;
  uniform vec4 uPetalE;

  uniform vec3 uStemP0;
  uniform vec3 uStemP1;
  uniform vec3 uStemP2;
  uniform vec3 uStemP3;
  uniform vec3 uStemTail;
  uniform vec4 uLeafParams;

  uniform vec3 uRibPts0;
  uniform vec3 uRibPts1;
  uniform vec3 uRibPts2;
  uniform vec3 uRibPts3;
  uniform vec3 uRibPts4;
  uniform int uRibCount;
  uniform float uRibSpread;
  uniform float uRibIsBow;
  uniform float uRibPhase;

  out vec2 vTexUV;
  out vec4 vColor;

  const float PI = 3.14159265359;

  float smooth01(float x) {
    float t = clamp(x, 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  float bloomEase(float x) {
    float t = clamp(x, 0.0, 1.0);
    if (t <= 0.0) return 0.0;
    if (t >= 1.0) return 1.0;
    float tension = t < 0.35
      ? (t / 0.35) * (t / 0.35) * 0.14
      : 0.14 + 0.86 * (1.0 - pow(max(1.0 - (t - 0.35) / 0.65, 0.0001), 2.55));
    float settle = t > 0.62
      ? sin(((t - 0.62) / 0.38) * PI) * 0.032
      : 0.0;
    return tension + settle;
  }

  float shapeWidth(int pType, float u) {
    if (pType == 0) {
      float base = 0.25 * (1.0 - u);
      float sVal = max(0.0, sin(pow(max(u, 0.0001), 0.78) * PI));
      float belly = pow(max(sVal, 0.0001), 0.64) * (0.9 + 0.2 * u);
      float tipCap = u > 0.90 ? cos(((u - 0.90) / 0.10) * PI * 0.44) : 1.0;
      return max(0.05, (base + belly) * tipCap);
    }
    if (pType == 1) {
      return 0.24 * (1.0 - u) + sin(pow(max(u, 0.0001), 0.52) * PI) * (0.94 + 0.16 * u * (1.0 - u));
    }
    if (pType == 2) {
      return 0.20 * (1.0 - u) + sin(pow(max(u, 0.0001), 0.64) * PI) * (1.0 - 0.08 * u * u);
    }
    if (pType == 3) {
      return 0.16 * (1.0 - u) + sin(pow(max(u, 0.0001), 0.76) * PI) * (1.0 - 0.28 * u);
    }
    return 0.36 * pow(max(1.0 - u, 0.0001), 0.9) + pow(max(1.0 - u, 0.0001), 0.55) * sin(pow(max(u, 0.0001), 0.44) * PI) * 1.15;
  }

  vec3 evalStem(float t) {
    if (t <= 0.78) {
      float s = t / 0.78;
      float ms = 1.0 - s;
      return ms*ms*ms * uStemP0 + 3.0*ms*ms*s * uStemP1 + 3.0*ms*s*s * uStemP2 + s*s*s * uStemP3;
    }
    return mix(uStemP3, uStemTail, (t - 0.78) / 0.22);
  }

  vec3 evalStemTan(float t) {
    if (t <= 0.78) {
      float s = t / 0.78;
      float ms = 1.0 - s;
      vec3 d = 3.0*ms*ms*(uStemP1 - uStemP0) + 6.0*ms*s*(uStemP2 - uStemP1) + 3.0*s*s*(uStemP3 - uStemP2);
      return normalize(d + vec3(0.0, 0.0001, 0.0));
    }
    return normalize(uStemTail - uStemP3 + vec3(0.0, -0.0001, 0.0));
  }

  vec3 getRibPt(int i) {
    if (i <= 0) return uRibPts0;
    if (i == 1) return uRibPts1;
    if (i == 2) return uRibPts2;
    if (i == 3) return uRibPts3;
    return uRibPts4;
  }

  vec3 getPaletteColor(float sLv) {
    if (sLv < 0.38) {
      return mix(uColor0, uColor1, clamp(sLv / 0.38, 0.0, 1.0));
    } else if (sLv < 0.68) {
      return mix(uColor1, uColor2, clamp((sLv - 0.38) / 0.30, 0.0, 1.0));
    }
    return mix(uColor2, uColor3, clamp((sLv - 0.68) / 0.34, 0.0, 1.0));
  }

  float getAlphaBias(int idx) {
    if (idx <= 0) return uAlphaBias0.x;
    if (idx == 1) return uAlphaBias0.y;
    if (idx == 2) return uAlphaBias0.z;
    if (idx == 3) return uAlphaBias0.w;
    return uAlphaBias4;
  }

  void cullVertex() {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vTexUV = vec2(0.0);
    vColor = vec4(0.0);
  }

  void main() {
    float u = aUV.x;
    float v = aUV.y;
    int tone = int(aToneDir.x + 0.5);
    int dirOrFil = int(aToneDir.y + 0.5);

    // Choreographed entrance reveal word-by-word
    float introVis = 1.0;
    float introShimmer = 0.0;
    if (uIntroTime < 5.8) {
      float tStart = 0.0;
      float dur = 1.0;
      float metric = u;
      if (uKind == 5) {
        tStart = 0.0; dur = 0.95; metric = fract(v / (2.0 * PI) + u * 0.25);
      } else if (uKind == 6) {
        tStart = 0.45 + uRibPhase * 0.14; dur = 0.95; metric = u;
      } else if (uKind == 2) {
        if (u <= 0.78) {
          tStart = 0.55 + uIntroDelay; dur = 1.45; metric = (0.78 - u) / 0.78;
        } else {
          tStart = 0.55 + uIntroDelay; dur = 0.85; metric = (u - 0.78) / 0.22;
        }
      } else if (uKind == 3) {
        float stProgress = (0.78 - uLeafParams.x) / 0.78;
        tStart = 0.55 + uIntroDelay + stProgress * 1.45;
        dur = 0.95;
        metric = u;
      } else if (uKind == 1) {
        tStart = 0.55 + uIntroDelay + 1.38; dur = 0.75; metric = u;
      } else if (uKind == 0) {
        float layerDelay = uPetalLayer == 4 ? 0.0 : float(4 - uPetalLayer) * 0.10;
        tStart = 0.55 + uIntroDelay + 1.55 + layerDelay;
        dur = 1.10;
        metric = u;
      } else if (uKind == 4) {
        tStart = 4.3; dur = 0.9; metric = u;
      }

      float front = (uIntroTime - tStart) / dur;
      if (front <= 0.0 || metric > front) {
        cullVertex();
        return;
      }
      float distF = front - metric;
      introVis = smooth01(distF * 9.0);
      if (front < 1.25) {
        introShimmer = exp(-distF * 9.0);
      }
    }

    vec3 W = vec3(0.0);
    vec3 T = vec3(1.0, 0.0, 0.0);
    vec3 col = uColor1;
    float alpha = 0.72;
    float viewFade = 1.0;

    if (uKind == 0) {
      float u2 = u * u;
      float v2 = v * v;
      float rawT = (uFlowerBloom - uPetalE.y) / max(0.001, uPetalE.z - uPetalE.y);
      float localB = bloomEase(rawT);
      float colorB = clamp(localB, 0.0, 1.0);
      float tipB = bloomEase(rawT * 1.18);
      float baseB = bloomEase(max(0.0, rawT - 0.14) / 0.86);

      float breathe = uGlobalBloom > 0.98
        ? sin(uWindTime * 1.15 + uPetalA.x * 2.0 + uWindPhase) * 0.022
        : sin(uWindTime * 1.15 + uPetalA.x * 2.0 + uWindPhase) * 0.014 * colorB;

      float pScale = mix(uPetalB.y, 1.0, colorB) * uScale;
      float tilt = mix(uPetalB.z, uPetalB.w, baseB) + breathe;
      float curl = mix(uPetalC.x, uPetalC.y, tipB);
      float twistAmt = uPetalC.w * (1.0 - smooth01(rawT));
      float cork = uPetalE.w * u2 * u * colorB;
      float effAng = uPetalA.x + uPetalD.x * twistAmt * (0.25 + 0.75 * u) + cork;
      float sinA = sin(effAng), cosA = cos(effAng);

      float sLen = u * uPetalA.w * pScale;
      float reflexF = max(0.0, (u - 0.48) / 0.52);
      float localAng = tilt + curl * u2 + uPetalC.z * reflexF * reflexF * tipB;
      float sinL = sin(localAng), cosL = cos(localAng);

      float cupScale = uPetalB.x * 0.27 * (1.08 - 0.68 * colorB) * uScale;
      float cupNormF = (cupScale * 2.0) / (uPetalB.x * uScale * 0.5 + 1.0);
      float rimW = max(0.0, (u - 0.25) / 0.75) * (0.28 + 0.72 * v2);
      float ruffle = rimW > 0.0
        ? sin(u * uPetalD.z * PI + uPetalD.w + v * 2.15) * uPetalD.y * uScale * rimW
        : 0.0;
      float ws = shapeWidth(uPetalType, u);
      float rad = uPetalA.y * uScale + sLen * sinL - v2 * cupScale + ruffle;
      float tang = v * uPetalB.x * ws * 0.5 * pScale + uPetalE.x * uScale * u2;

      float lx = rad * cosA - tang * sinA;
      float ly = uPetalA.z * uScale + sLen * cosL + ruffle * 0.32;
      float lz = rad * sinA + tang * cosA;
      W = uHead + lx * uBx + ly * uUp + lz * uBz;

      float nr = cosL, nly = -sinL, nt = -v * cupNormF;
      float nlx = nr * cosA - nt * sinA, nlz = nr * sinA + nt * cosA;
      vec3 wN = normalize(nlx * uBx + nly * uUp + nlz * uBz);
      vec3 viewDir = normalize(uCamPos - W);
      float viewDot = dot(wN, viewDir);
      float flip = viewDot < 0.0 ? -1.0 : 1.0;
      float ndotl = max(0.0, dot(wN * flip, uLightDir));

      bool isSepal = (uPetalLayer == 4);
      float wake = isSepal ? (0.78 + 0.22 * colorB) : (0.64 + 0.44 * colorB);
      float ao = (0.48 + 0.52 * sqrt(max(u, 0.0))) * (0.70 + 0.30 * colorB);
      float lightVal = min(1.22, (0.38 + 0.72 * ndotl) * ao * wake);

      float layerBoost = uPetalLayer == 0 ? -0.06 : (uPetalLayer == 3 ? 0.14 : 0.0);
      float toneShift = tone == 2 ? 0.22 : (tone == 0 ? -0.14 : 0.0);
      float sLv = clamp(lightVal + layerBoost + toneShift, 0.0, 1.02);
      col = getPaletteColor(sLv);
      int bIdx = sLv < 0.38 ? 0 : (sLv < 0.68 ? 1 : (sLv < 0.90 ? 2 : 3));

      vec3 tLocal = dirOrFil == 0
        ? vec3(sinL * cosA, cosL, sinL * sinA)
        : vec3(-sinA, 0.02, cosA);
      T = normalize(tLocal.x * uBx + tLocal.y * uUp + tLocal.z * uBz);

      float toneMul = tone == 2 ? 1.24 : (tone == 0 ? 0.84 : 1.0);
      float crossDim = dirOrFil == 1 ? 0.66 : 1.0;
      viewFade = 0.62 + 0.38 * sqrt(max(abs(viewDot), 0.0));
      alpha = 0.64 * toneMul * crossDim * (0.64 + 0.40 * lightVal) * getAlphaBias(bIdx);

    } else if (uKind == 1) {
      float ca = cos(v), sa = sin(v);
      float rad = (11.5 + pow(max(u, 0.0001), 0.65) * 20.5 * uCalyxSwell) * uScale;
      float ly = (-24.0 + u * 34.0) * uScale;
      W = uHead + (ca * rad) * uBx + ly * uUp + (sa * rad) * uBz;
      vec3 tLocal = dirOrFil == 0 ? vec3(ca * 0.3, 0.95, sa * 0.3) : vec3(-sa, 0.0, ca);
      T = normalize(tLocal.x * uBx + tLocal.y * uUp + tLocal.z * uBz);
      col = tone == 2 ? uColor2 : (tone == 1 ? uColor1 : uColor0);
      alpha = 0.72 * getAlphaBias(tone);

    } else if (uKind == 2) {
      vec3 cP = evalStem(u);
      float rad = (10.5 - 3.4 * u + pow(max(1.0 - u, 0.0001), 5.0) * 4.0 * uCalyxSwell) * uScale;
      float ca = cos(v), sa = sin(v);
      W = cP + vec3(ca * rad, 0.0, sa * rad);
      T = dirOrFil == 0 ? evalStemTan(u) : vec3(-sa, 0.0, ca);
      float ndotl = max(0.0, ca * uLightDir.x + 0.14 * uLightDir.y + sa * uLightDir.z);
      int bIdx = (ndotl > 0.62 || tone == 2) ? 2 : (ndotl > 0.28 ? 1 : 0);
      col = bIdx == 2 ? uColor2 : (bIdx == 1 ? uColor1 : uColor0);
      alpha = 0.76 * (0.72 + 0.30 * ndotl) * getAlphaBias(bIdx);

    } else if (uKind == 3) {
      vec3 root = evalStem(uLeafParams.x);
      float yaw = uLeafParams.y + sin(uWindTime + uWindPhase + uLeafParams.x * 3.0) * 0.05;
      float cosY = cos(yaw), sinY = sin(yaw);
      float len = uLeafParams.z * uScale * (0.86 + 0.14 * uLeafLift);
      float wMax = uLeafParams.w * uScale * 0.5;
      float pitchUp = (1.0 - uLeafLift) * 0.48;
      float along = u * len;
      float across = v * sin(pow(max(u, 0.0001), 0.58) * PI) * wMax;
      float archY = (sin(u * PI * 0.85) * 22.0 - u * u * (32.0 - 16.0 * (1.0 - uLeafLift))) * uScale
                  + along * pitchUp * 0.45 + abs(v) * 4.0 * uScale;
      W = root + vec3(along * cosY - across * sinY, archY, along * sinY + across * cosY);
      float sSign = v < 0.0 ? -1.0 : 1.0;
      T = dirOrFil == 0
        ? normalize(vec3(cosY, 0.08, sinY))
        : normalize(vec3(0.55 * cosY - sSign * 0.83 * sinY, 0.08, 0.55 * sinY + sSign * 0.83 * cosY));
      col = tone == 2 ? uColor2 : (tone == 1 ? uColor1 : uColor0);
      alpha = 0.74 * (tone == 2 ? 1.18 : 0.90) * (dirOrFil == 1 ? 0.70 : 1.0) * getAlphaBias(tone);

    } else if (uKind == 4) {
      if (uStamenWake < 0.03) {
        cullVertex();
        return;
      }
      float fi = float(dirOrFil);
      float frac = (fi + 0.5) / 32.0;
      float hJitter = fract(sin(fi * 12.9898 + uWindPhase * 3.1) * 43758.5453) * 12.0 - 6.0;
      float ring = 0.24 + frac * 0.92;
      float heightF = 44.0 + (1.0 - frac * 0.44) * 28.0 + hJitter;
      float pulse = 1.0 + 0.04 * sin(uWindTime * 2.2 + fi * 0.7);
      float rMax = (6.0 + 24.0 * ring) * (0.30 + 0.70 * uStamenWake) * uScale * pulse;
      float hMax = heightF * (0.36 + 0.64 * uStamenWake) * uScale;
      float rr = rMax * pow(max(u, 0.0001), 1.32);
      float hh = 14.0 * uScale + u * hMax - u * u * 7.0 * uScale;
      float ca = cos(v), sa = sin(v);
      W = uHead + (ca * rr) * uBx + hh * uUp + (sa * rr) * uBz;
      bool isAnther = (tone == 3);
      vec3 tLocal = isAnther ? vec3(-sa, 0.15, ca) : vec3(ca * 0.35, 0.92, sa * 0.35);
      T = normalize(tLocal.x * uBx + tLocal.y * uUp + tLocal.z * uBz);
      col = isAnther ? uColor4 : uColor3;
      alpha = (isAnther ? 0.96 : 0.62) * uStamenWake * getAlphaBias(isAnther ? 4 : 3);

    } else if (uKind == 5) {
      float yWrap = -354.0 + u * 38.0;
      float ca = cos(v), sa = sin(v);
      W = vec3(ca * 44.0, yWrap, sa * 35.0);
      T = vec3(-sa, 0.0, ca);
      col = tone == 1 ? uColor1 : uColor0;
      alpha = 0.80 * (tone == 1 ? 1.15 : 0.92) * getAlphaBias(tone);

    } else {
      float maxIdx = float(uRibCount - 1);
      float fIdx = u * maxIdx;
      int i0 = min(uRibCount - 2, int(floor(fIdx)));
      float frac = fIdx - float(i0);
      vec3 p0 = getRibPt(i0);
      vec3 p1 = getRibPt(i0 + 1);
      float swayR = uRibIsBow > 0.5 ? 0.0 : sin(uWindTime * 0.9) * 6.0;
      vec3 baseP = mix(p0, p1, frac);
      float bowSpread = uRibIsBow > 0.5 ? (0.65 + 0.35 * sin(u * PI)) : 1.0;
      W = vec3(
        baseP.x + swayR * u,
        baseP.y + v * uRibSpread * bowSpread,
        baseP.z + (uRibIsBow > 0.5 ? 0.0 : v * 2.5)
      );
      T = normalize(p1 - p0 + vec3(0.0001, 0.0, 0.0));
      col = tone == 1 ? uColor1 : uColor0;
      alpha = 0.82 * (tone == 1 ? 1.16 : 0.94) * getAlphaBias(tone);
    }

    vec3 d = W - uCamPos;
    float cz = dot(d, uCamFwd);
    if (cz < 22.0) {
      cullVertex();
      return;
    }

    float invZ = uFov / cz;
    float sx = dot(d, uCamRight) * invZ;
    float sy = dot(d, uCamUp) * invZ;

    int langIdx = int(clamp(aLang, 0.0, uLangCount - 1.0) + 0.5);
    vec4 r0 = texelFetch(uRects, ivec2(langIdx, 0), 0);
    vec4 r1 = texelFetch(uRects, ivec2(langIdx, 1), 0);
    float ax = floor(r0.r * 255.0 + 0.5) * 256.0 + floor(r1.r * 255.0 + 0.5);
    float ay = floor(r0.g * 255.0 + 0.5) * 256.0 + floor(r1.g * 255.0 + 0.5);
    float aw = floor(r0.b * 255.0 + 0.5) * 256.0 + floor(r1.b * 255.0 + 0.5);

    float aspect = aw / max(1.0, uAtlasRowH);
    float fitScale = min(1.0, 4.4 / max(aspect, 0.01));
    float baseHPx = clamp(uTextWorldH * invZ * (1.0 + introShimmer * 0.28), 2.5, 30.0);
    float hPx = baseHPx * mix(1.0, fitScale, 0.65);
    float wPx = hPx * aspect;

    vec3 d2 = (W + T * 6.0) - uCamPos;
    float cz2 = max(12.0, dot(d2, uCamFwd));
    float inv2 = uFov / cz2;
    float d2x = dot(d2, uCamRight) * inv2 - sx;
    float d2y = dot(d2, uCamUp) * inv2 - sy;
    float ang = (abs(d2x) + abs(d2y) > 0.0001) ? atan(d2y, d2x) : 0.0;
    if (ang > PI * 0.5) ang -= PI;
    else if (ang < -PI * 0.5) ang += PI;

    float caR = cos(ang), saR = sin(ang);
    vec2 local = aCorner * vec2(wPx, hPx);
    vec2 rot = vec2(local.x * caR - local.y * saR, local.x * saR + local.y * caR);
    vec2 ndc = (vec2(sx, sy) + rot) / (uViewport * 0.5);

    if (abs(ndc.x) > 1.35 || abs(ndc.y) > 1.35) {
      cullVertex();
      return;
    }

    float dof = min(1.0, abs(cz - uFocusZ) / max(1.0, uFocusRange));
    float finalAlpha = clamp(
      alpha * viewFade * (1.0 - dof * 0.42) * uZoomBoost * introVis * (1.0 + introShimmer * 0.45),
      0.0,
      0.96
    );

    gl_Position = vec4(ndc, 0.0, 1.0);
    vTexUV = vec2(
      (ax + (aCorner.x + 0.5) * aw) / uAtlasSize.x,
      (ay + (0.5 - aCorner.y) * uAtlasRowH) / uAtlasSize.y
    );
    vColor = vec4(col * (1.0 + introShimmer * 0.35), finalAlpha);
  }
  `;

  const FRAG_SRC = `#version 300 es
  precision highp float;

  uniform sampler2D uAtlas;
  in vec2 vTexUV;
  in vec4 vColor;
  out vec4 fragColor;

  void main() {
    float a = texture(uAtlas, vTexUV).a * vColor.a;
    if (a < 0.015) discard;
    fragColor = vec4(vColor.rgb, a);
  }
  `;

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error("Shader compile error:", gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  function createProgram(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error("Program link error:", gl.getProgramInfoLog(p));
    }
    return p;
  }

  const bgProg = createProgram(BG_VERT_SRC, BG_FRAG_SRC);
  const BG_U = {};
  ["uViewport", "uAtlas", "uEngRect", "uAtlasSize", "uAtlasRowH", "uIntroTime", "uTime"].forEach((name) => {
    BG_U[name] = gl.getUniformLocation(bgProg, name);
  });

  const prog = createProgram(VERT_SRC, FRAG_SRC);
  const U = {};
  [
    "uViewport", "uFov", "uTextWorldH", "uCamPos", "uCamFwd", "uCamRight", "uCamUp", "uLightDir",
    "uAtlas", "uRects", "uAtlasSize", "uAtlasRowH", "uLangCount",
    "uWindTime", "uFocusZ", "uFocusRange", "uZoomBoost", "uIntroTime", "uGlobalBloom",
    "uKind", "uHead", "uBx", "uUp", "uBz", "uScale", "uWindPhase",
    "uFlowerBloom", "uCalyxSwell", "uStamenWake", "uLeafLift", "uIntroDelay",
    "uColor0", "uColor1", "uColor2", "uColor3", "uColor4", "uAlphaBias0", "uAlphaBias4",
    "uPetalType", "uPetalLayer", "uPetalA", "uPetalB", "uPetalC", "uPetalD", "uPetalE",
    "uStemP0", "uStemP1", "uStemP2", "uStemP3", "uStemTail", "uLeafParams",
    "uRibPts0", "uRibPts1", "uRibPts2", "uRibPts3", "uRibPts4",
    "uRibCount", "uRibSpread", "uRibIsBow", "uRibPhase"
  ].forEach((name) => {
    U[name] = gl.getUniformLocation(prog, name);
  });

  // Shared static quad buffer
  const quadCorners = new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]);
  const bufQuad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufQuad);
  gl.bufferData(gl.ARRAY_BUFFER, quadCorners, gl.STATIC_DRAW);

  // VAO for background English-only text ("I LOVE U PRISHA" + "28-DEC")
  const vaoBg = gl.createVertexArray();
  const bufBg = gl.createBuffer();
  let bgInstanceCount = 0;

  gl.bindVertexArray(vaoBg);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufQuad);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(0, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, bufBg);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 40, 0);
  gl.vertexAttribDivisor(1, 1);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 40, 8);
  gl.vertexAttribDivisor(2, 1);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 40, 20);
  gl.vertexAttribDivisor(3, 1);
  gl.enableVertexAttribArray(4);
  gl.vertexAttribPointer(4, 1, gl.FLOAT, false, 40, 36);
  gl.vertexAttribDivisor(4, 1);

  // VAO for 3D bouquet
  const vaoScene = gl.createVertexArray();
  gl.bindVertexArray(vaoScene);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufQuad);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(0, 0);

  const bufUV = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufUV);
  gl.bufferData(gl.ARRAY_BUFFER, pUV, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribDivisor(1, 1);

  const bufToneDir = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufToneDir);
  gl.bufferData(gl.ARRAY_BUFFER, pToneDir, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribDivisor(2, 1);

  const bufLang = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufLang);
  gl.bufferData(gl.ARRAY_BUFFER, pLang, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribDivisor(3, 1);

  gl.bindVertexArray(null);

  // =========================================================================
  // Vector glyph paths for "I LOVE U PRISHA" and "28-DEC" (y=0 bottom, y=1 top)
  // =========================================================================
  function arcPts(cx, cy, rx, ry, a0, a1, segs) {
    const out = [];
    for (let i = 0; i <= segs; i++) {
      const a = a0 + (a1 - a0) * (i / segs);
      out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return out;
  }

  const GLYPHS = {
    " ": { w: 0.36, strokes: [] },
    "I": {
      w: 0.44,
      strokes: [
        [[0.22, 0.11], [0.22, 0.89]],
        [[0.02, 0.97], [0.42, 0.97]],
        [[0.02, 0.03], [0.42, 0.03]]
      ]
    },
    "L": {
      w: 0.60,
      strokes: [
        [[0.08, 0.04], [0.08, 0.98]],
        [[0.16, 0.03], [0.56, 0.03]]
      ]
    },
    "O": {
      w: 0.74,
      strokes: [arcPts(0.37, 0.50, 0.30, 0.46, 0, Math.PI * 2, 28)]
    },
    "V": {
      w: 0.70,
      strokes: [
        [[0.04, 0.98], [0.33, 0.06]],
        [[0.37, 0.06], [0.66, 0.98]]
      ]
    },
    "E": {
      w: 0.60,
      strokes: [
        [[0.08, 0.02], [0.08, 0.98]],
        [[0.16, 0.97], [0.56, 0.97]],
        [[0.16, 0.51], [0.48, 0.51]],
        [[0.16, 0.03], [0.56, 0.03]]
      ]
    },
    "U": {
      w: 0.70,
      strokes: [
        [[0.08, 0.98], ...arcPts(0.35, 0.34, 0.27, 0.31, Math.PI, Math.PI * 2, 18), [0.62, 0.98]]
      ]
    },
    "P": {
      w: 0.66,
      strokes: [
        [[0.08, 0.02], [0.08, 0.98]],
        [[0.16, 0.97], ...arcPts(0.36, 0.73, 0.23, 0.24, Math.PI * 0.5, -Math.PI * 0.5, 14), [0.16, 0.49]]
      ]
    },
    "R": {
      w: 0.68,
      strokes: [
        [[0.08, 0.02], [0.08, 0.98]],
        [[0.16, 0.97], ...arcPts(0.36, 0.73, 0.22, 0.24, Math.PI * 0.5, -Math.PI * 0.5, 14), [0.16, 0.49]],
        [[0.35, 0.43], [0.62, 0.02]]
      ]
    },
    "S": {
      w: 0.66,
      strokes: [
        [
          ...arcPts(0.33, 0.74, 0.24, 0.23, Math.PI * 0.16, Math.PI * 1.48, 16),
          ...arcPts(0.33, 0.26, 0.25, 0.23, Math.PI * 0.48, -Math.PI * 0.86, 16)
        ]
      ]
    },
    "H": {
      w: 0.68,
      strokes: [
        [[0.08, 0.02], [0.08, 0.98]],
        [[0.60, 0.02], [0.60, 0.98]],
        [[0.16, 0.50], [0.52, 0.50]]
      ]
    },
    "A": {
      w: 0.72,
      strokes: [
        [[0.04, 0.02], [0.34, 0.96]],
        [[0.38, 0.96], [0.68, 0.02]],
        [[0.19, 0.36], [0.53, 0.36]]
      ]
    },
    "2": {
      w: 0.64,
      strokes: [
        [...arcPts(0.32, 0.73, 0.24, 0.24, Math.PI * 0.90, -Math.PI * 0.22, 16), [0.07, 0.04]],
        [[0.13, 0.03], [0.59, 0.03]]
      ]
    },
    "8": {
      w: 0.64,
      strokes: [
        arcPts(0.32, 0.74, 0.21, 0.22, 0, Math.PI * 2, 20),
        arcPts(0.32, 0.26, 0.24, 0.23, 0, Math.PI * 2, 20)
      ]
    },
    "-": {
      w: 0.44,
      strokes: [
        [[0.05, 0.48], [0.39, 0.48]]
      ]
    },
    "D": {
      w: 0.68,
      strokes: [
        [[0.08, 0.02], [0.08, 0.98]],
        [[0.16, 0.97], ...arcPts(0.28, 0.50, 0.34, 0.47, Math.PI * 0.5, -Math.PI * 0.5, 20), [0.16, 0.03]]
      ]
    },
    "C": {
      w: 0.66,
      strokes: [
        arcPts(0.36, 0.50, 0.29, 0.46, Math.PI * 0.25, Math.PI * 1.75, 22)
      ]
    }
  };

  // Pure red for LOVE; pink & white for everything else
  const BG_COL_RED_A = hexToVec3("#ff1e3a");
  const BG_COL_RED_B = hexToVec3("#ff5268");
  const BG_COL_PINK_A = hexToVec3("#ff5aa8");
  const BG_COL_PINK_B = hexToVec3("#ff94c8");
  const BG_COL_WHITE = hexToVec3("#fff5fa");
  const BG_COL_BLUSH = hexToVec3("#ffd2e8");

  function measureTextUnits(str, gap) {
    let total = 0;
    for (let i = 0; i < str.length; i++) {
      const g = GLYPHS[str[i]];
      total += g ? g.w : 0.4;
      if (i < str.length - 1) total += gap;
    }
    return total;
  }

  function appendPolylineWords(out, worldPts, offsetPx, phraseH, alpha, color, phaseNorm) {
    const pts = [];
    for (let i = 0; i < worldPts.length; i++) {
      const prev = worldPts[Math.max(0, i - 1)];
      const next = worldPts[Math.min(worldPts.length - 1, i + 1)];
      const tx = next[0] - prev[0];
      const ty = next[1] - prev[1];
      const tlen = Math.hypot(tx, ty) || 1;
      const nx = -ty / tlen;
      const ny = tx / tlen;
      pts.push([worldPts[i][0] + nx * offsetPx, worldPts[i][1] + ny * offsetPx]);
    }

    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    const totalLen = cum[cum.length - 1];
    if (totalLen < 2) return;

    const targetW = phraseH * engAspect;
    const gap = Math.max(2.0, phraseH * 0.35);
    const count = Math.max(1, Math.floor((totalLen + gap * 0.6) / (targetW + gap)));
    const slot = totalLen / count;

    const fitMul = Math.min(1.0, (slot * 0.94) / Math.max(targetW, 1));
    const hPx = phraseH * Math.max(0.62, fitMul);
    const wPx = hPx * engAspect;

    for (let k = 0; k < count; k++) {
      const s = (k + 0.5) * slot;
      let seg = 0;
      while (seg < cum.length - 2 && cum[seg + 1] < s) seg++;
      const segLen = Math.max(0.0001, cum[seg + 1] - cum[seg]);
      const t = (s - cum[seg]) / segLen;
      const px = lerp(pts[seg][0], pts[seg + 1][0], t);
      const py = lerp(pts[seg][1], pts[seg + 1][1], t);

      let ang = Math.atan2(pts[seg + 1][1] - pts[seg][1], pts[seg + 1][0] - pts[seg][0]);
      if (ang > Math.PI * 0.5) ang -= Math.PI;
      else if (ang < -Math.PI * 0.5) ang += Math.PI;

      out.push(px, py, wPx, hPx, ang, color[0], color[1], color[2], alpha, phaseNorm);
    }
  }

  let viewW = 1280;
  let viewH = 720;

  function rebuildBackgroundText() {
    if (!atlasReady) return;
    const out = [];

    const mainText = "I LOVE U PRISHA";
    const subText = "28-DEC";
    const mainGap = 0.13;
    const subGap = 0.16;

    const mainUnits = measureTextUnits(mainText, mainGap);
    const maxW = Math.min(viewW * 0.90, viewH * 1.66);
    const mainH = Math.max(30, Math.min(viewH * 0.118, maxW / mainUnits));
    const subH = mainH * 0.50;

    // Lifted high near top edge so the 10-flower bouquet gets wide, unobstructed FOV below
    const lineGap = mainH * 0.19;
    const mainTopY = Math.min(viewH * 0.468, viewH * 0.5 - 14);
    const mainBottomY = mainTopY - mainH;
    const subBottomY = mainBottomY - lineGap - subH;

    // Render "I LOVE U PRISHA" — double crisp strands for unmistakable glow & legibility
    const mainWidthPx = mainUnits * mainH;
    const mainPhraseH = Math.max(4.6, Math.min(8.4, mainH * 0.072));
    const strandOff = mainPhraseH * 0.58;
    let penX = -mainWidthPx * 0.5;

    for (let i = 0; i < mainText.length; i++) {
      const ch = mainText[i];
      const g = GLYPHS[ch];
      if (!g) continue;
      const isLove = i >= 2 && i <= 5;   // L, O, V, E -> pure RED
      const isPrisha = i >= 9;           // P, R, I, S, H, A -> pink & white blend
      const phaseNorm = Math.min(1, Math.max(0, (penX + mainWidthPx * 0.5) / Math.max(1, mainWidthPx)));

      for (let si = 0; si < g.strokes.length; si++) {
        const wPts = g.strokes[si].map(([gx, gy]) => [penX + gx * mainH, mainBottomY + gy * mainH]);
        if (isLove) {
          appendPolylineWords(out, wPts, -strandOff, mainPhraseH, 0.94, BG_COL_RED_A, phaseNorm);
          appendPolylineWords(out, wPts, strandOff, mainPhraseH, 0.96, BG_COL_RED_B, phaseNorm);
        } else if (isPrisha) {
          const outerCol = (i % 2 === 0) ? BG_COL_PINK_A : BG_COL_PINK_B;
          appendPolylineWords(out, wPts, -strandOff, mainPhraseH, 0.94, outerCol, phaseNorm);
          appendPolylineWords(out, wPts, strandOff, mainPhraseH, 0.95, BG_COL_WHITE, phaseNorm);
        } else {
          appendPolylineWords(out, wPts, -strandOff, mainPhraseH, 0.96, BG_COL_WHITE, phaseNorm);
          appendPolylineWords(out, wPts, strandOff, mainPhraseH, 0.90, BG_COL_BLUSH, phaseNorm);
        }
      }
      penX += (g.w + mainGap) * mainH;
    }

    // Render smaller "28-DEC" underneath — crisp single strand in pink & white
    const subUnits = measureTextUnits(subText, subGap);
    const subWidthPx = subUnits * subH;
    const subPhraseH = Math.max(4.4, Math.min(7.4, subH * 0.125));
    penX = -subWidthPx * 0.5;

    for (let i = 0; i < subText.length; i++) {
      const ch = subText[i];
      const g = GLYPHS[ch];
      if (!g) continue;
      const phaseNorm = Math.min(1, Math.max(0, 0.18 + 0.64 * ((penX + subWidthPx * 0.5) / Math.max(1, subWidthPx))));
      const col = (i === 0 || i === 1 || i === 4) ? BG_COL_PINK_B : BG_COL_WHITE;

      for (let si = 0; si < g.strokes.length; si++) {
        const wPts = g.strokes[si].map(([gx, gy]) => [penX + gx * subH, subBottomY + gy * subH]);
        appendPolylineWords(out, wPts, 0, subPhraseH, 0.94, col, phaseNorm);
      }
      penX += (g.w + subGap) * subH;
    }

    const bgData = new Float32Array(out);
    bgInstanceCount = out.length / 10;
    gl.bindBuffer(gl.ARRAY_BUFFER, bufBg);
    gl.bufferData(gl.ARRAY_BUFFER, bgData, gl.STATIC_DRAW);
  }

  // High-resolution crisp mipmapped phrase atlas (+ anisotropic filtering when available)
  const texAtlas = gl.createTexture();
  const texRects = gl.createTexture();
  const anisoExt =
    gl.getExtension("EXT_texture_filter_anisotropic") ||
    gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic") ||
    gl.getExtension("MOZ_EXT_texture_filter_anisotropic");

  function buildAtlasAndUpload() {
    ensureEnglishIndex();
    const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048;
    const widthTarget = Math.min(4096, maxTex);
    const n = phrases.length;

    const mc = document.createElement("canvas");
    const mctx = mc.getContext("2d");

    let fontPx = 30;
    let rowH = 42;
    let pad = 10;
    let rects = [];
    let neededH = 0;

    while (fontPx >= 14) {
      mctx.font = `500 ${fontPx}px ${FONT_STACK}`;
      rects = [];
      let px = pad;
      let py = pad;
      for (let i = 0; i < n; i++) {
        const tw = Math.ceil(Math.max(14, Math.min(420, mctx.measureText(phrases[i]).width + 10)));
        if (px + tw + pad > widthTarget) {
          px = pad;
          py += rowH;
        }
        rects.push([px, py, tw]);
        px += tw + pad;
      }
      neededH = py + rowH + pad;
      if (neededH <= Math.min(2048, maxTex)) break;
      fontPx -= 2;
      rowH = Math.ceil(fontPx * 1.40);
    }

    let powH = 256;
    while (powH < neededH && powH < maxTex) powH *= 2;
    const atlasW = widthTarget;
    const atlasH = powH;
    const atlasRowH = rowH;

    const ac = document.createElement("canvas");
    ac.width = atlasW;
    ac.height = atlasH;
    const actx = ac.getContext("2d");
    actx.clearRect(0, 0, atlasW, atlasH);
    actx.font = `500 ${fontPx}px ${FONT_STACK}`;
    actx.textAlign = "center";
    actx.textBaseline = "middle";
    actx.fillStyle = "#ffffff";
    for (let i = 0; i < n; i++) {
      const [rx, ry, rw] = rects[i];
      actx.fillText(phrases[i], rx + rw * 0.5, ry + rowH * 0.5);
    }

    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texAtlas);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ac);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (anisoExt) {
      const maxAniso = gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 4;
      gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, maxAniso));
    }

    const rectTexW = 1024;
    const rectData = new Uint8Array(rectTexW * 2 * 4);
    for (let i = 0; i < Math.min(n, rectTexW); i++) {
      const [rx, ry, rw] = rects[i];
      const o0 = i * 4;
      const o1 = (rectTexW + i) * 4;
      rectData[o0] = (rx >> 8) & 255;
      rectData[o0 + 1] = (ry >> 8) & 255;
      rectData[o0 + 2] = (rw >> 8) & 255;
      rectData[o0 + 3] = 255;
      rectData[o1] = rx & 255;
      rectData[o1 + 1] = ry & 255;
      rectData[o1 + 2] = rw & 255;
      rectData[o1 + 3] = 255;
    }

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texRects);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, rectTexW, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, rectData);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    engRect = rects[engLangIdx] || rects[0];
    atlasRowHRef = atlasRowH;
    atlasSizeRef = [atlasW, atlasH];
    engAspect = engRect[2] / Math.max(1, atlasRowH);
    atlasReady = true;

    gl.useProgram(bgProg);
    gl.uniform1i(BG_U.uAtlas, 0);
    gl.uniform4f(BG_U.uEngRect, engRect[0], engRect[1], engRect[2], 0);
    gl.uniform2f(BG_U.uAtlasSize, atlasW, atlasH);
    gl.uniform1f(BG_U.uAtlasRowH, atlasRowH);

    gl.useProgram(prog);
    gl.uniform1i(U.uAtlas, 0);
    gl.uniform1i(U.uRects, 1);
    gl.uniform2f(U.uAtlasSize, atlasW, atlasH);
    gl.uniform1f(U.uAtlasRowH, atlasRowH);
    gl.uniform1f(U.uLangCount, Math.min(n, rectTexW));

    rebuildBackgroundText();
  }

  const lightDir = norm3(0.42, 0.78, 0.46);
  gl.useProgram(prog);
  gl.uniform3f(U.uLightDir, lightDir[0], lightDir[1], lightDir[2]);
  gl.uniform1f(U.uTextWorldH, TEXT_WORLD_HEIGHT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.disable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 1);

  let dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (atlasReady) rebuildBackgroundText();
  }
  window.addEventListener("resize", resize);
  resize();

  // Closer hero framing (dist 1240, ty 48) giving full, bold FOV on all 10 flowers below "28-DEC"
  const TOUR_STOPS = [
    { label: "Full 10-Flower Bouquet", dist: 1240, yaw: 0.14, pitch: 0.22, tx: 0, ty: 48, tz: 0 },
    { label: "Hero Pink Rose Heart", dist: 215, yaw: 0.22, pitch: 0.80, tx: 22, ty: 132, tz: 64 },
    { label: "Crown Yellow Anchor", dist: 220, yaw: -0.45, pitch: 0.66, tx: -148, ty: 196, tz: -140 },
    { label: "Royal Purple Crown", dist: 220, yaw: 0.55, pitch: 0.70, tx: 108, ty: 208, tz: -195 },
    { label: "Sunset Orange Blossom", dist: 220, yaw: 1.05, pitch: 0.56, tx: 320, ty: 108, tz: -66 },
    { label: "Blue Sapphire Wing", dist: 215, yaw: 2.25, pitch: 0.44, tx: 282, ty: -20, tz: -255 },
    { label: "Rose Pink Back Blossom", dist: 215, yaw: 3.68, pitch: 0.48, tx: -175, ty: -48, tz: -256 },
    { label: "Indigo Twilight Bloom", dist: 215, yaw: -1.35, pitch: 0.48, tx: -328, ty: 44, tz: -72 },
    { label: "Classic Red Front-Left", dist: 215, yaw: -0.70, pitch: 0.48, tx: -176, ty: 52, tz: 168 },
    { label: "Cascading White Blossom", dist: 205, yaw: 0.22, pitch: 0.36, tx: 62, ty: -42, tz: 266 },
    { label: "Ruby Red Front-Right", dist: 215, yaw: 0.82, pitch: 0.42, tx: 285, ty: -24, tz: 152 },
    { label: "Tied Ribbon & 10 Stems", dist: 275, yaw: 0.14, pitch: -0.04, tx: 0, ty: -336, tz: 12 },
    { label: "Full Overhead View", dist: 1080, yaw: 4.85, pitch: 0.96, tx: 0, ty: 24, tz: 0 },
    { label: "Returning to Hero Frame", dist: 1240, yaw: 6.42, pitch: 0.22, tx: 0, ty: 48, tz: 0 }
  ];

  let simTime = 0;
  let lastNow = performance.now();
  let playing = true;
  let autoTour = true;
  let speed = 1;
  let userDist = 1240;
  let userYaw = 0.14;
  let userPitch = 0.22;
  let userTx = 0;
  let userTy = 48;
  let userTz = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let lastPhase = "";

  function setPhase(text) {
    if (phaseLabel && text !== lastPhase) {
      phaseLabel.textContent = text;
      lastPhase = text;
    }
  }
  function updateBadge() {
    if (statusText) {
      statusText.textContent = `${TOTAL_TEXTS.toLocaleString()} "I love you"s · 10 flowers · ${langCountLabel}`;
    }
  }
  updateBadge();

  if (togglePlayBtn) {
    togglePlayBtn.addEventListener("click", () => {
      playing = !playing;
      togglePlayBtn.textContent = playing ? "Pause" : "Play";
    });
  }
  if (replayBloomBtn) {
    replayBloomBtn.addEventListener("click", () => {
      simTime = 0;
      playing = true;
      if (togglePlayBtn) togglePlayBtn.textContent = "Pause";
    });
  }
  if (toggleModeBtn) {
    toggleModeBtn.addEventListener("click", () => {
      autoTour = !autoTour;
      toggleModeBtn.textContent = autoTour ? "Auto Tour" : "Free Explore";
      toggleModeBtn.classList.toggle("active", !autoTour);
    });
  }
  if (speedSlider) {
    speedSlider.addEventListener("input", () => {
      speed = parseFloat(speedSlider.value);
    });
  }

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    if (autoTour) {
      autoTour = false;
      if (toggleModeBtn) {
        toggleModeBtn.textContent = "Free Explore";
        toggleModeBtn.classList.add("active");
      }
    }
  });
  window.addEventListener("pointerup", () => { dragging = false; });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    userYaw -= dx * 0.0065;
    userPitch = Math.max(-1.15, Math.min(1.42, userPitch + dy * 0.0065));
  });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (autoTour) {
      autoTour = false;
      if (toggleModeBtn) {
        toggleModeBtn.textContent = "Free Explore";
        toggleModeBtn.classList.add("active");
      }
    }
    userDist = Math.max(95, Math.min(2200, userDist * (e.deltaY > 0 ? 1.09 : 0.92)));
  }, { passive: false });

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    playing = false;
    setPhase("Graphics context paused — refresh page to resume");
  });

  function evalStemCPU(f, t) {
    if (t <= 0.78) {
      const s = t / 0.78;
      const ms = 1 - s;
      const a = ms * ms * ms, b = 3 * ms * ms * s, c = 3 * ms * s * s, d = s * s * s;
      return [
        a * f.stemP0[0] + b * f.stemP1[0] + c * f.stemP2[0] + d * f.stemP3[0],
        a * f.stemP0[1] + b * f.stemP1[1] + c * f.stemP2[1] + d * f.stemP3[1],
        a * f.stemP0[2] + b * f.stemP1[2] + c * f.stemP2[2] + d * f.stemP3[2]
      ];
    }
    const lt = (t - 0.78) / 0.22;
    return [
      lerp(f.stemP3[0], f.stemTail[0], lt),
      lerp(f.stemP3[1], f.stemTail[1], lt),
      lerp(f.stemP3[2], f.stemTail[2], lt)
    ];
  }

  function renderFrame(now) {
    const rawDt = Math.max(0, (now - lastNow) * 0.001);
    lastNow = now;
    if (playing) {
      simTime += Math.min(0.05, rawDt) * speed;
    }

    const introT = Math.min(INTRO_DURATION, simTime);
    const globalBloom = Math.max(0, Math.min(1, (simTime - BLOOM_START_T) / BLOOM_DURATION));
    const windTime = simTime * 0.62;
    const bowWeight = smoothstep(globalBloom);

    for (let fi = 0; fi < flowers.length; fi++) {
      const f = flowers[fi];
      const swayX = Math.sin(windTime + f.windPhase) * 6.0 * (0.4 + 0.6 * bowWeight);
      const swayZ = Math.cos(windTime * 0.8 + f.windPhase) * 4.5 * (0.4 + 0.6 * bowWeight);
      const hx = f.head[0] + swayX;
      const hy = f.head[1] + Math.sin(windTime * 0.9 + f.windPhase) * 2.5 * bowWeight;
      const hz = f.head[2] + swayZ;
      f.curHead[0] = hx; f.curHead[1] = hy; f.curHead[2] = hz;
      f.curBloom = Math.max(0, Math.min(1, globalBloom + (globalBloom > 0 ? f.bloomOffset : 0)));
      f.calyxSwell = 0.84 + 0.16 * smoothstep(f.curBloom * 1.15);
      f.stamenWake = smoothstep((f.curBloom - 0.68) / 0.30);
      f.leafLift = smoothstep((f.curBloom - 0.12) / 0.82);

      const up = f.basis.up;
      const sc = f.scale;
      f.stemP0[0] = hx - up[0] * 20 * sc;
      f.stemP0[1] = hy - up[1] * 20 * sc;
      f.stemP0[2] = hz - up[2] * 20 * sc;
      f.stemP1[0] = f.stemP0[0] - up[0] * 124;
      f.stemP1[1] = f.stemP0[1] - up[1] * 124;
      f.stemP1[2] = f.stemP0[2] - up[2] * 124;
    }

    let camDist, camYaw, camPitch, tx, ty, tz;
    if (autoTour) {
      if (simTime < INTRO_DURATION) {
        const e = smoothstep(simTime / INTRO_DURATION);
        camDist = lerp(1300, 1180, e);
        camYaw = lerp(-0.14, 0.14, e);
        camPitch = lerp(0.14, 0.22, e);
        tx = 0; ty = lerp(24, 48, e); tz = 0;
        setPhase(
          simTime < 1.4 ? "Entrance · Ribbon Bow Weaving Into Place"
          : simTime < 3.0 ? "Entrance · Ten Stems & Leaves Rising"
          : "Entrance · Ten Sleeping Buds Materializing"
        );
      } else if (simTime < BLOOM_START_T) {
        const e = smoothstep((simTime - INTRO_DURATION) / HOLD_DURATION);
        camDist = lerp(1180, 860, e);
        camYaw = lerp(0.14, 0.18, e);
        camPitch = lerp(0.22, 0.38, e);
        tx = lerp(0, 18, e);
        ty = lerp(48, 108, e);
        tz = lerp(0, 42, e);
        setPhase("Ten Sleeping Buds · Ready to Bloom");
      } else if (globalBloom < 1.0) {
        const closeIn = smoothstep(globalBloom / 0.22);
        const pullOut = smoothstep((globalBloom - 0.62) / 0.38);
        const zoomBlend = closeIn * (1 - pullOut);

        camDist = lerp(lerp(860, 1240, pullOut), 440, zoomBlend);
        camYaw = lerp(lerp(0.18, 0.14, pullOut), 0.24, zoomBlend);
        camPitch = lerp(lerp(0.38, 0.22, pullOut), 0.56, zoomBlend);
        tx = lerp(lerp(18, 0, pullOut), 22, zoomBlend);
        ty = lerp(lerp(108, 48, pullOut), 124, zoomBlend);
        tz = lerp(lerp(42, 0, pullOut), 54, zoomBlend);

        setPhase(
          globalBloom < 0.22 ? "Blooming · Sepals Curling Back"
          : globalBloom < 0.44 ? "Blooming · Jasmine Star & Lotus Tiers Untwisting"
          : globalBloom < 0.68 ? "Blooming · Tulip Cups Relaxing & Rose Spirals Opening"
          : globalBloom < 0.88 ? "Blooming · Golden Hearts Awakening · Revealing All 10 Flowers"
          : `Full Bouquet · 10 Flowers · ${TOTAL_TEXTS.toLocaleString()} "I love you"s`
        );
      } else {
        const tourT = ((simTime - (BLOOM_START_T + BLOOM_DURATION)) % TOUR_DURATION) / TOUR_DURATION;
        const n = TOUR_STOPS.length;
        const segFloat = tourT * n;
        const idx = Math.floor(segFloat);
        const f = segFloat - idx;
        const s0 = TOUR_STOPS[(idx - 1 + n) % n];
        const s1 = TOUR_STOPS[idx];
        const s2 = TOUR_STOPS[(idx + 1) % n];
        const s3 = TOUR_STOPS[(idx + 2) % n];
        camDist = Math.max(95, catmullRom(s0.dist, s1.dist, s2.dist, s3.dist, f));
        camYaw = catmullRom(s0.yaw, s1.yaw, s2.yaw, s3.yaw, f);
        camPitch = Math.max(-1.1, Math.min(1.4, catmullRom(s0.pitch, s1.pitch, s2.pitch, s3.pitch, f)));
        tx = catmullRom(s0.tx, s1.tx, s2.tx, s3.tx, f);
        ty = catmullRom(s0.ty, s1.ty, s2.ty, s3.ty, f);
        tz = catmullRom(s0.tz, s1.tz, s2.tz, s3.tz, f);
        setPhase(`Bouquet Tour · ${s1.label}`);
      }
      userDist = camDist; userYaw = camYaw; userPitch = camPitch;
      userTx = tx; userTy = ty; userTz = tz;
    } else {
      camDist = userDist; camYaw = userYaw; camPitch = userPitch;
      tx = userTx; ty = userTy; tz = userTz;
      setPhase("Free Explore · Drag to Orbit · Scroll to Zoom");
    }

    const cosP = Math.cos(camPitch);
    const camX = tx + Math.sin(camYaw) * cosP * camDist;
    const camY = ty + Math.sin(camPitch) * camDist;
    const camZ = tz + Math.cos(camYaw) * cosP * camDist;

    let fx = tx - camX, fy = ty - camY, fz = tz - camZ;
    const flen = Math.hypot(fx, fy, fz) || 1;
    fx /= flen; fy /= flen; fz /= flen;
    let rx = -fz, ry = 0, rz = fx;
    const rlen = Math.hypot(rx, ry, rz) || 1;
    rx /= rlen; rz /= rlen;
    const ux = ry * fz - rz * fy;
    const uy = rz * fx - rx * fz;
    const uz = rx * fy - ry * fx;
    const fov = Math.min(viewW * 0.95, viewH * 1.04);

    gl.clear(gl.COLOR_BUFFER_BIT);

    // Pass 1: Background English-only "I LOVE U PRISHA" / "28-DEC"
    if (bgInstanceCount > 0 && atlasReady) {
      gl.useProgram(bgProg);
      gl.bindVertexArray(vaoBg);
      gl.uniform2f(BG_U.uViewport, viewW, viewH);
      gl.uniform1f(BG_U.uIntroTime, introT);
      gl.uniform1f(BG_U.uTime, simTime);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, bgInstanceCount);
    }

    // Pass 2: 3D Multilingual 10-Flower Bouquet floating in front
    gl.useProgram(prog);
    gl.bindVertexArray(vaoScene);
    gl.uniform2f(U.uViewport, viewW, viewH);
    gl.uniform1f(U.uFov, fov);
    gl.uniform3f(U.uCamPos, camX, camY, camZ);
    gl.uniform3f(U.uCamFwd, fx, fy, fz);
    gl.uniform3f(U.uCamRight, rx, ry, rz);
    gl.uniform3f(U.uCamUp, ux, uy, uz);
    gl.uniform1f(U.uWindTime, windTime);
    gl.uniform1f(U.uFocusZ, camDist);
    gl.uniform1f(U.uFocusRange, camDist < 420 ? 240 : (camDist < 850 ? 440 : 780));
    gl.uniform1f(U.uZoomBoost, lerp(1.0, 1.24, smoothstep((920 - camDist) / 620)));
    gl.uniform1f(U.uIntroTime, introT);
    gl.uniform1f(U.uGlobalBloom, globalBloom);

    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      let px = 0, py = -335, pz = 0;
      if (p.kind === 0) {
        const f = p.flower, b = f.basis, s = p.sortAnchorLocal;
        px = f.curHead[0] + s[0] * b.bx[0] + s[1] * b.up[0] + s[2] * b.bz[0];
        py = f.curHead[1] + s[0] * b.bx[1] + s[1] * b.up[1] + s[2] * b.bz[1];
        pz = f.curHead[2] + s[0] * b.bx[2] + s[1] * b.up[2] + s[2] * b.bz[2];
      } else if (p.kind === 1 || p.kind === 4) {
        px = p.flower.curHead[0]; py = p.flower.curHead[1]; pz = p.flower.curHead[2];
      } else if (p.kind === 2) {
        const mid = evalStemCPU(p.flower, 0.5);
        px = mid[0]; py = mid[1]; pz = mid[2];
      } else if (p.kind === 3) {
        const lp = evalStemCPU(p.flower, p.leafParams[0]);
        px = lp[0]; py = lp[1]; pz = lp[2];
      } else if (p.kind === 6) {
        const m = p.ribPts[p.ribCount >> 1];
        px = m[0]; py = m[1]; pz = m[2];
      }
      p.cz = (px - camX) * fx + (py - camY) * fy + (pz - camZ) * fz;
    }
    parts.sort((a, b) => b.cz - a.cz);

    let lastFlower = null;
    let lastPal = null;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.kind === 4 && p.flower.stamenWake < 0.03) continue;

      gl.uniform1i(U.uKind, p.kind);

      if (p.palette !== lastPal) {
        const c = p.palette.colors;
        const b = p.palette.bias;
        gl.uniform3f(U.uColor0, c[0][0], c[0][1], c[0][2]);
        gl.uniform3f(U.uColor1, c[1][0], c[1][1], c[1][2]);
        gl.uniform3f(U.uColor2, c[2][0], c[2][1], c[2][2]);
        gl.uniform3f(U.uColor3, c[3][0], c[3][1], c[3][2]);
        gl.uniform3f(U.uColor4, c[4][0], c[4][1], c[4][2]);
        gl.uniform4f(U.uAlphaBias0, b[0], b[1], b[2], b[3]);
        gl.uniform1f(U.uAlphaBias4, b[4]);
        lastPal = p.palette;
      }

      if (p.flower && p.flower !== lastFlower) {
        const f = p.flower;
        gl.uniform3f(U.uHead, f.curHead[0], f.curHead[1], f.curHead[2]);
        gl.uniform3f(U.uBx, f.basis.bx[0], f.basis.bx[1], f.basis.bx[2]);
        gl.uniform3f(U.uUp, f.basis.up[0], f.basis.up[1], f.basis.up[2]);
        gl.uniform3f(U.uBz, f.basis.bz[0], f.basis.bz[1], f.basis.bz[2]);
        gl.uniform1f(U.uScale, f.scale);
        gl.uniform1f(U.uWindPhase, f.windPhase);
        gl.uniform1f(U.uFlowerBloom, f.curBloom);
        gl.uniform1f(U.uCalyxSwell, f.calyxSwell);
        gl.uniform1f(U.uStamenWake, f.stamenWake);
        gl.uniform1f(U.uLeafLift, f.leafLift);
        gl.uniform1f(U.uIntroDelay, f.introDelay);
        gl.uniform3f(U.uStemP0, f.stemP0[0], f.stemP0[1], f.stemP0[2]);
        gl.uniform3f(U.uStemP1, f.stemP1[0], f.stemP1[1], f.stemP1[2]);
        gl.uniform3f(U.uStemP2, f.stemP2[0], f.stemP2[1], f.stemP2[2]);
        gl.uniform3f(U.uStemP3, f.stemP3[0], f.stemP3[1], f.stemP3[2]);
        gl.uniform3f(U.uStemTail, f.stemTail[0], f.stemTail[1], f.stemTail[2]);
        lastFlower = f;
      }

      if (p.kind === 0) {
        gl.uniform1i(U.uPetalType, p.typeId);
        gl.uniform1i(U.uPetalLayer, p.layer);
        gl.uniform4f(U.uPetalA, p.petalA[0], p.petalA[1], p.petalA[2], p.petalA[3]);
        gl.uniform4f(U.uPetalB, p.petalB[0], p.petalB[1], p.petalB[2], p.petalB[3]);
        gl.uniform4f(U.uPetalC, p.petalC[0], p.petalC[1], p.petalC[2], p.petalC[3]);
        gl.uniform4f(U.uPetalD, p.petalD[0], p.petalD[1], p.petalD[2], p.petalD[3]);
        gl.uniform4f(U.uPetalE, p.petalE[0], p.petalE[1], p.petalE[2], p.petalE[3]);
      } else if (p.kind === 3) {
        gl.uniform4f(U.uLeafParams, p.leafParams[0], p.leafParams[1], p.leafParams[2], p.leafParams[3]);
      } else if (p.kind === 6) {
        gl.uniform3f(U.uRibPts0, p.ribPts[0][0], p.ribPts[0][1], p.ribPts[0][2]);
        gl.uniform3f(U.uRibPts1, p.ribPts[1][0], p.ribPts[1][1], p.ribPts[1][2]);
        gl.uniform3f(U.uRibPts2, p.ribPts[2][0], p.ribPts[2][1], p.ribPts[2][2]);
        gl.uniform3f(U.uRibPts3, p.ribPts[3][0], p.ribPts[3][1], p.ribPts[3][2]);
        gl.uniform3f(U.uRibPts4, p.ribPts[4][0], p.ribPts[4][1], p.ribPts[4][2]);
        gl.uniform1i(U.uRibCount, p.ribCount);
        gl.uniform1f(U.uRibSpread, p.ribSpread);
        gl.uniform1f(U.uRibIsBow, p.ribIsBow);
        gl.uniform1f(U.uRibPhase, p.ribPhase);
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, bufUV);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 8, p.start * 8);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufToneDir);
      gl.vertexAttribPointer(2, 2, gl.UNSIGNED_BYTE, false, 2, p.start * 2);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufLang);
      gl.vertexAttribPointer(3, 1, gl.UNSIGNED_SHORT, false, 2, p.start * 2);

      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, p.count);
    }

    gl.bindVertexArray(null);
    requestAnimationFrame(renderFrame);
  }

  const waitMs = (ms) => new Promise((res) => setTimeout(res, ms));
  async function init() {
    const fetchLangs = fetch("./languages.json")
      .then((r) => {
        if (!r.ok) throw new Error("missing");
        return r.json();
      })
      .then((data) => {
        const list = data
          .map((item) => (item && item.phrase ? item.phrase.trim() : ""))
          .filter(Boolean);
        if (list.length >= 20) {
          phrases = list;
          ensureEnglishIndex();
          langCountLabel = `${phrases.length} languages loaded`;
          reassignLanguages();
          gl.bindBuffer(gl.ARRAY_BUFFER, bufLang);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, pLang);
          updateBadge();
          return true;
        }
        return false;
      })
      .catch(() => false);

    const fontGate = document.fonts && document.fonts.ready
      ? Promise.race([document.fonts.ready, waitMs(1200)])
      : Promise.resolve();

    const loadedEarly = await Promise.race([fetchLangs, waitMs(1400).then(() => null)]);
    await fontGate;

    buildAtlasAndUpload();
    lastNow = performance.now();
    requestAnimationFrame(renderFrame);

    if (loadedEarly === null) {
      const lateOk = await fetchLangs;
      if (lateOk) buildAtlasAndUpload();
    }
  }

  init();
})();
