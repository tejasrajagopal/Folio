  // the framed hero with the orbit, and its opening (the logo is drawn, the pictures open out of a stack). The preview's panel can set others.
  if (window.FOLIO_HERO === undefined) window.FOLIO_HERO = 'ring';
  if (window.FOLIO_REVEAL === undefined) window.FOLIO_REVEAL = 'stack';
  // The hero's orbit: its own pictures (works/orbit/<id>.webp, 1024×576, made by tools/orbit-images.py), in ring order. Neighbours
  // are chosen so that no two from the same project, and no two of the same colour, sit side by side.
  const ORBIT = ["doud","river-spend","paw","nyuway-shelter","cotravelin-halftone","then","wayfind","avant-vault",
    "onli-logo","bento","nyuway-code","cotravelin-map","booking","health","onli-cards","ideas"];
  // The work. Every entry is a tile (works/<id>.webp; its proportions, from Figma's Works page, are in TILE, blur.js), in reading order.
  // GRID holds the six projects: their tiles open the project's gallery (GALLERIES, works/<project>/). Everything else is
  // in the Lab, and its tiles open in the lightbox.
  const WORKS = [
    ["nyuway-1","Nyuway — Website"],["avant-1","Avant — Identity"],["river-1","River — AI agent for e-commerce"],
    ["cotravelin-1","Cotravelin — Campaign"],["onli-1","Onli — Wordmark"],["timelaps-1","Timelaps — Wordmark"],
    ["oud-2","D’Oud — Website"],["scira-3","Scira — AI search"],["sky","Sky — Interactive"],["bank-1","IDFC — App"],
    ["card-flip","Card Flip — Interactive"],["booking-1","Snabbit — One booking"],["wayfind-1","Wayfind — Website"],["bitewing-3","Bitewing — Website"],
    ["labyrinth","Labyrinth — Interactive"],["care-3","Ra Health — Health app"],["realised-3","Realised — Posters"],["different-1","Built Different — Posters"],
    ["silence","Silence of the Lambs — Interactive"],["rupee-1","Zinc — Post series"],["dacoits-1","Dacoits of Chambal — Posters"]
  ];
  // A Lab tile can stand for a series: it flips through these pictures (reel.js) and the lightbox goes through them, in this order.
  // The first is the tile itself; the second value describes the picture for screen readers.
  const SERIES = {
    "oud-2": [["oud-2","Wordmark"],["oud-3","The Expedition"],["oud-1","Website"]],
    "scira-3": [["scira-3","Wordmark"],["scira-2","Ask anything"],["scira-4","Speed of thought"],["scira-1","AI search"]],
    "bitewing-3": [["bitewing-3","Website"],["bitewing-2","Documents"]],
    "care-3": [["care-3","Mark"],["care-1","Health app"],["care-2","Monitoring"],["care-5","Statistics"]],
    "realised-3": [["realised-3",""],["realised-7",""],["realised-4",""],["realised-5",""],["realised-6",""]],
    "different-1": [["different-1",""],["different-2",""],["different-3",""],["different-4",""]],
    "rupee-1": [["rupee-1","What moves the rupee"],["rupee-2","Capital gains"],["rupee-3","Fixed and fragile"],["rupee-4","INR-USD exchange"],["rupee-5","Double taxation"],["rupee-6","Why should I know this?"],["rupee-7","Every Indian investor"]],
    "dacoits-1": [["dacoits-1",""],["dacoits-2",""],["dacoits-3",""],["dacoits-4",""],["dacoits-5",""]]
  };
  // Lab tiles that open something live instead of a picture: the piece itself, full screen, on a page of its own without any controls.
  const LIVE = { "sky": "lab/sky/", "labyrinth": "lab/labyrinth/", "silence": "prototypes/silence/#show", "card-flip": "lab/card-flip/" };
  const CLIPS = new Set(["card-flip"]);                                         // tiles that play a loop (clips.js)
  const VER = { "nyuway-1": "?v=3" };                                           // a picture changed under the same name: a new address, past the cache
  const GRID = new Set(["nyuway-1","avant-1","river-1","cotravelin-1","onli-1","timelaps-1"]);
  const BIG = GRID;                                                             // what the Projects tab shows: one 16:9 tile for each project
  const LAB = new Set(WORKS.map(w => w[0]).filter(id => !/^(nyuway|avant|river)-/.test(id) && !GRID.has(id)));   // the Lab tab
  const HIDDEN = {}, SIZES = {};
  // what the project view says about each project (descriptions as on enframe.studio; `_default` is the Figma placeholder)
  const PROJECT_INFO = {
    _default: { description: 'Project is a company that does so and so across so many verticals', industry: 'Industry', disciplines: 'Brand/Motion/Product' },
    'Nyuway': { line: 'Enterprise AI security and compliance', industry: 'AI Security', disciplines: 'Brand/Web',
      description: 'Nyuway empowers enterprises to stay secure by preventing data leaks, shadow AI, and compliance risks across modern AI tools. Its brand identity blends the dynamic energy of matrix-style technographics with the clarity of glass — a visual language of transparency and strength.' },
    'Avant': { line: 'Real-world asset tokenisation platform', industry: 'Crypto', disciplines: 'Brand/Product',
      description: 'Avant is a wealth management platform for crypto treasury teams to collateralize bitcoin and earn real-world yield. Users borrow stablecoins against their bitcoin collateral and trade ownership stakes of whiskey, real estate, and clean energy.' },
    'River': { line: 'AI audits for Meta Ads campaigns', industry: 'AI / Marketing', disciplines: 'Brand/Product',
      description: 'River is an AI-powered tool that gives you a clear, actionable audit of your Meta Ads campaigns. It pinpoints what’s working, what’s wasting budget, and what to do next — all explained in plain English, not marketing jargon.' },
    'Cotravelin': { line: 'Expert-led small group trips', industry: 'Travel', disciplines: 'Brand/Web',
      description: 'Cotravelin runs expert-led group trips for people who want more than just a holiday. Small groups, big adventures: solo, with friends or with a better half, on 50+ epic destinations.' },
    'Onli': { line: 'A club for learning AI by building', industry: 'AI / Education', disciplines: 'Brand/Web',
      description: 'Onli is a club where people learn AI by building, guided by experts and surrounded by others taking the same first step. Every session ends with something they made.' },
    'Timelaps': { line: 'AI-native brand tracking for consumer brands', industry: 'AI / Brand tracking', disciplines: 'Brand/Web',
      description: 'Timelaps is AI-native brand intelligence for consumer brands. It tracks 82 markets with one consistent methodology, so the numbers are comparable everywhere.' },
  };
  // the gallery images that move (scenes in src/motion/scenes.js)
  const MOTION = { nyuway: '04 05 08 10 11 12 16', river: '02 03 04 08 09', avant: '10', cotravelin: '01 04 07 10', onli: '01 02 06 10', timelaps: '03 04 05 07 10 12 14' };
  const MAX_DUMMIES = 30;

  // ---------- DialKit config (defaults = Tejas's tuned values) ----------
  const worksCfg = { _collapsed:true };
  WORKS.forEach(([id,title]) => { worksCfg[id] = { _collapsed:true, title, size:[SIZES[id]||1,0.3,3,0.01], show:!HIDDEN[id] }; });

  const cfg = {
    Layout: {
      radius:[1.01,0.3,1.6,0.01],
      tilt:[36,0,70,1],
      perspective:[4150,800,8000,50],
      centreX:[0,-500,500,1],          // nudge from the auto-centred ring, px
      centreY:[0,-400,400,1],          // nudge from the auto-centred ring, px
      startAngle:[-27,-180,180,1],
      stacking:{ type:"select", options:[{value:"depth (pops)",label:"Depth (eased swap)"},{value:"deck (smooth)",label:"Deck (no swap)"}], default:"depth (pops)" },
    },
    Cards: {
      width:[481,80,720,1],
      aspect:{ type:"select", options:["16:9","3:2","4:3","1:1","4:5"], default:"16:9" },
      cornerRadius:[0,0,48,1],
      fit:{ type:"select", options:["cover","contain"], default:"cover" },
      shadow:[0.04,0,0.8,0.01],
      hoverZoom:[1,1,1.4,0.01],
    },
    Frame: {
      show:{ type:"select", options:["always","front only","hover","never"], default:"always" },
      border:true,
      colour:"#cbcbcb",
      gradient:false,
      colourB:"#ff2a2a",
      gradientAngle:[58,0,360,1],
      gradientSpin:[0,-180,180,1],
      borderWidth:[0,0,6,0.5],
      handles:false,
      handleSize:[7,0,24,1],
      handlePosition:{ type:"select", options:["outside","centred","inside"], default:"centred" },
      label:false,
      labelText:{ type:"select", options:["frame id","title"], default:"frame id" },
      labelColor:"#8a8a8a",
      labelSize:[12,6,20,1],
      labelGap:[6,0,24,1],
      keepCrisp:true,
    },
    "Size by position": {
      front:[1.24,0.3,3,0.01],
      sides:[1.15,0.3,3,0.01],
      back:[1,0.1,2,0.01],
      perspectiveSize:false,
    },
    Depth: {
      backOpacity:[1,0,1,0.01],
      backBlur:[3.5,0,12,0.1],
      backGreyscale:[0,0,1,0.01],
      falloff:[4,0.3,4,0.05],
    },
    Intro: {
      play:true,
      replay:{ type:"action" },
      logoDraw:[1.35,0.2,3,0.05],        // Tide draw-on, seconds
      logoHold:[0.25,0,3,0.05],
      logoScale:[1.6,0.5,6,0.05],
      logoStays:true,
      flight:[1.3,0.3,2.5,0.05],
      stagger:[75,0,200,1],             // average ms between cards; front cards get the widest gaps
      order:{ type:"select", options:["front first","back first","around"], default:"front first" },
      fromScale:[2.4,1.2,5,0.05],
      fromBlur:[2,0,12,0.5],              // depth of field while near the camera (kept light: heavy blur read as a broken card)
      settleScale:[1,1,2,0.01],          // >1: cards land this much bigger, then ripple down to size (off: they fly straight to their final size)
      rippleSpread:[0.6,0,1.5,0.05],     // s for the scale-down wave to travel from the front of the ring to the back
      rippleDur:[0.95,0.3,2,0.05],       // s each card takes to spring down (with a little overshoot)
      textIn:[0.7,0.1,3,0.05],
      lockScroll:true,
      oncePerSession:false,
    },
    Expand: {
      width:[0.82,0.4,0.98,0.01],
      openMs:[500,150,1200,10],
      closeMs:[320,100,1000,10],
    },
    Dummies: {
      count:[0,0,MAX_DUMMIES,1],
      size:[1,0.3,3,0.01],
      fill:"#e3e3e3",
      labelColor:"#9a9a9a",
      showLabel:true,
      placement:{ type:"select", options:["after works","interleave"], default:"interleave" },
    },
    Mobile: {
      _collapsed:true,
      breakpoint:[1024,400,1600,10],   // below this width: no orbit (the phone layout)
      cardWidth:[112,60,320,1],
      radius:[1.38,0.4,1.8,0.01],
      tilt:[78,0,85,1],
      centreY:[0,-500,200,1],
      maxWorks:[10,3,16,1],
      textTop:[50,40,75,1],
      blur:[0.3,0,1,0.05],
      ctaShort:"Get in touch",
      layout:{ type:"select", options:[{value:"list",label:"List (no orbit)"},{value:"orbit",label:"Orbit"}], default:"list" },
    },
    Choreography: {
      heroOut:[0.5,0.2,1.5,0.05],
      statementIn:[0.5,0.2,1.5,0.05],
      read:[1.5,0.5,4,0.05],
      bandIn:[0,0,2,0.05],          // scroll between the orbit leaving and the statement (it was the gradient's rise; there is no gradient now)
      hold:[0.2,0,1,0.05],          // pause once the statement has read in, before the gradient carries it away
      exit:[0.9,0.5,3,0.05],
      flyStagger:[0.5,0,1.5,0.01],
    },
    Scroll: {
      smooth:true,
      lerp:[0.16,0.02,0.5,0.005],   // smooth-scroll catch-up per frame (higher = less trailing)   // smooth-scroll catch-up per frame (higher = less trailing)
      wheelMultiplier:[1,0.3,3,0.05],
    },
    Motion: {
      direction:{ type:"select", options:["clockwise","counter"], default:"clockwise" },
      autoSpeed:[3,0,30,0.5],
      drag:true,
      dragSensitivity:[1,0.2,3,0.05],
      ease:[0.1,0.02,0.4,0.005],
      maxSpeed:[3,0.5,8,0.1],
      scrollSpin:[1,0,4,0.05],
      mouseParallax:[0,0,3,0.05],
    },
    Theme: {
      mode:{ type:"select", options:["light","dark","system"], default:"light" },
      showToggle:true,
      darkBackground:"#0f0f0f",
      darkInk:"#f0eee9",
      darkMute:"#8f8b84",
      darkFrame:"#3a3a3a",
      darkLine:"#232323",
    },
    Text: {
      name:"Tejas Rajagopal",
      nameSize:[45,24,200,1],
      subtitle:"Generalist designer working across brand & product to bring ideas to reality",
      showCaption:false,
      showLogos:true,
      yearsLabel:"5+ Years working at",
      ctaLabel:"Get in touch",
      aboutLink:"about.html",
      ctaLink:"mailto:tejasrajagopal2004@gmail.com",
      showCta:true,
      textAboveCards:true,
      showHint:true,
      statement:"Every startup starts as a story. I help founders tell it through brand, product and marketing, so the idea feels real from day one.",
      statementLead:6,
      background:"#ffffff",
      ink:"#141414",
    },
    "Theme transition": {
      blur:[12,2,30,1],                 // how soft the screen goes while the theme switches, px
      duration:[0.5,0.2,1.5,0.05],      // seconds for the whole switch (blur in + blur out)
    },
    Responsive: {
      scaleWithScreen:true,             // desktop: cards and orbit offsets shrink with the window
      referenceWidth:[2048,900,2600,10],// window width at which cards reach full size (13" laptops get ~70%)
      minScale:[0.45,0.2,1,0.05],       // never shrink cards below this share of their size
      clearText:false,                   // cards covering the hero text or the paragraph fade away
      padding:[24,0,120,2],             // breathing room kept around the text, px
      tolerance:[0.03,0,0.4,0.01],      // share of the text a card may cover before it starts to fade
      fadeRange:[0.08,0.02,0.6,0.01],    // further coverage over which it fades out completely
    },
    Wave: {
      startOpacity:[0.25,0,1,0.05],     // unread letters, as a share of the ink colour
      duration:[0.8,0.2,2,0.05],        // seconds each letter takes: grey → gradient → ink
      peak:[0.3,0.1,0.6,0.05],          // when in that time it reaches the gradient's first colour
      scrub:[0.12,0,0.6,0.01],          // how loosely the wave front follows the scroll
    },
    Works: worksCfg,
  };

