(function () {
  'use strict';

  // Two sparse line drawings at most per province; each stays anchored to its
  // province's world segment instead of changing when the HUD city changes.
  // Single continuous silhouettes with only the identifying structure.
  const shapes = {
    hoanKiem: 'M-34 0V-27H34V0M-29 -27V-51H29V-27M-35 -51L-24 -63H24L35 -51M-17 -63V-78H17V-63M-23 -78L0 -91L23 -78M-7 0V-19Q0 -27 7 -19V0',
    khueVan: 'M-60 0V-43H-39V0M39 0V-43H60V0M-70 -43L-57 -60H57L70 -43M-49 -60V-102H49V-60M-59 -102L-40 -115H40L59 -102M0 -70A15 15 0 1 0 0 -100A15 15 0 1 0 0 -70',
    communal: 'M-61 0V-39H61V0M-81 -40Q-67 -43 -58 -62H58Q67 -43 81 -40M-87 -43Q-70 -59 -62 -75H62Q70 -59 87 -43M-49 -75L-29 -91H29L49 -75M-15 0V-26Q0 -38 15 -26V0',
    phoHienTemple: 'M-72 0V-42H72V0M-85 -42Q-70 -46 -58 -65H58Q70 -46 85 -42M-56 -65V-82H56V-65M-69 -82Q-49 -85 -37 -103H37Q49 -85 69 -82M-17 0V-29Q0 -45 17 -29V0',
    opera: 'M-72 0V-64H72V0M-82 -64L-55 -82H55L82 -64M-42 -82L0 -105L42 -82M-47 0V-52M-23 0V-52M23 0V-52M47 0V-52M-14 0V-21Q0 -33 14 -21V0',
    halong: 'M-90 0Q-72 -14 -64 -7Q-43 -70 -29 -60L-14 -11Q-4 -8 3 -10Q12 -43 20 -39L32 -10Q44 -11 52 -26Q62 -32 72 0M-17 0H16L7 -8H-6ZM-3 -2V-21L11 -2',
    mine: 'M-58 0V-68H-16V0M-61 -68H-13M-55 -68L-37 -105L-18 -68M-37 -105V-115M-16 -48L61 -12H79M-16 -40L61 -4H79M55 -15V0M-51 -68L-16 0M-16 -68L-51 0',
    mountainGate: 'M-93 0L-63 -70L-43 -32L-7 -106L28 -42L55 -82L94 0M-25 0V-42H25V0M-31 -42Q0 -74 31 -42M-10 0V-25Q0 -37 10 -25V0',
    waterfall: 'M-92 0L-74 -78H-34L-26 -36Q0 -31 26 -36L40 -87H75L93 0M-18 -36V0M0 -35V0M18 -36V0',
    fanSiPan: 'M-94 0L-59 -66L-35 -31L0 -119L35 -32L61 -78L94 0M-15 -94L0 -119L15 -94M0 -119V-132',
    terraces: 'M-92 0Q-63 -71 -27 -97Q5 -113 35 -72Q59 -39 92 0M-72 -25Q-40 -42 -11 -30Q19 -17 51 -44M-80 -9Q-46 -25 -16 -13Q21 0 65 -21',
    victoryMonument: 'M-83 0Q-39 -18 0 -13Q41 -18 83 0M-36 -14V-72H36V-14M-24 -72L-12 -104H12L24 -72M-3 -104V-119L24 -110L-3 -105M-11 -14V-48H11V-14',
    tea: 'M-95 0Q-59 -51 -20 -17Q20 -64 58 -27Q78 -10 95 0M-60 -5Q-46 -25 -28 -15M-10 -9Q13 -40 34 -29',
    hungTemple: 'M-58 0V-47H58V0M-81 -48Q-69 -50 -61 -71H61Q69 -50 81 -48M-65 -71L-43 -97H43L65 -71M-12 0V-32H12V0',
    tamCoc: 'M-97 0Q-77 -81 -55 -80Q-29 -75 -21 -8M21 -8Q36 -88 63 -80Q86 -64 97 0M-30 0Q0 -27 30 0M-17 0H17L8 -7H-8ZM0 -2V-25L11 -2',
    citadel: 'M-79 0V-48H79V0M-88 -48V-60H-65V-51H-35V-60H-12V-51H12V-60H35V-51H65V-60H88V-48M-16 0V-30Q0 -49 16 -30V0',
    vinhSquare: 'M-69 0H69M-50 0V-15H50V0M-34 -15V-28H34V-15M-23 -28Q-22 -46 -13 -52Q-4 -57 -3 -65Q-13 -70 -12 -82Q-12 -101 0 -103Q12 -101 12 -82Q13 -70 3 -65Q4 -57 13 -52Q22 -46 23 -28M-42 -15Q-51 -29 -62 -25M42 -15Q51 -29 62 -25',
    ngoMon: 'M-77 0V-48H77V0M-85 -48L-69 -65H69L85 -48M-59 -65V-81H59V-65M-70 -81L-46 -101H46L70 -81M-17 0V-34H17V0M-64 0V-25H-39V0M39 0V-25H64V0',
    dragonBridge: 'M-91 -12Q0 -85 88 -12M-88 -12H89M-66 -18V0M-30 -42V0M6 -47V0M42 -37V0M69 -23V0M-74 -19Q-51 -65 -17 -57Q14 -45 40 -54L71 -45L86 -27L72 -31',
    island: 'M-96 0Q-56 -65 -30 -55L-7 -10M12 -11Q38 -68 58 -58L88 0M-24 0H24L14 -15H-13ZM-4 -2V-51L13 -2',
    lake: 'M-92 0Q-48 -46 -14 -24Q19 -57 55 -22Q76 -18 92 0M-69 -10Q-46 -20 -27 -9',
    longhouse: 'M-75 -18V-63H73V-18M-86 -63L-62 -88H48L86 -63M-59 -18V0M57 -18V0M-18 -18V-48H14V-18M-47 -18L-22 -18M-49 0L-22 -18',
    ponagar: 'M-55 0V-80H-9V0M-64 -80L-32 -111L0 -80M17 0V-58H61V0M9 -58L39 -87L69 -58M-48 0V-40Q-32 -59 -16 -40V0M28 0V-33Q39 -46 50 -33V0',
    dalatStation: 'M-77 0V-58H77V0M-87 -58L-61 -91L-34 -58L-5 -105L25 -58L51 -91L85 -58M-18 -58V0M18 -58V0M-65 -44H-44V-22H-65M44 -44H65V-22H44M0 -78A8 8 0 1 0 0 -94A8 8 0 1 0 0 -78',
    riverBridge: 'M-90 -17Q0 -76 90 -17M-90 -17H90M-61 -17V0M-25 -40V0M12 -43V0M50 -30V0',
    cauDai: 'M-65 0V-54H65V0M-79 -54L-57 -73H57L79 -54M-38 -73V-102H38V-73M-51 -102L0 -125L51 -102M-19 0V-39Q0 -54 19 -39V0',
    benThanh: 'M-78 0V-46H78V0M-89 -46L-58 -65H58L89 -46M-22 -65V-99H22V-65M-32 -99L0 -121L32 -99M0 -77A9 9 0 1 0 0 -95A9 9 0 1 0 0 -77M-13 0V-35H13V0',
    lotus: 'M-55 0V-51M-2 0V-82M52 0V-56M-72 -50Q-55 -72 -39 -50Q-55 -43 -72 -50M-22 -82Q-3 -110 16 -82Q-3 -70 -22 -82M35 -55Q52 -78 69 -55Q52 -45 35 -55M-55 -51Q-66 -76 -76 -66M-55 -51Q-47 -77 -37 -68M-3 -82Q-18 -112 -28 -97M-3 -82Q12 -111 25 -96M52 -56Q42 -81 32 -72M52 -56Q65 -80 77 -71',
    floatingMarket: 'M-80 0H-5L-20 -10H-65ZM15 0H87L72 -12H37ZM-43 -2V-73L-9 -62L-43 -55M48 -2V-64L79 -53L48 -46',
    pagoda: 'M-59 0V-39H59V0M-78 -39Q-61 -40 -50 -59H50Q61 -40 78 -39M-50 -59V-78H50V-59M-65 -78Q-48 -80 -37 -97H37Q48 -80 65 -78M-17 0V-24H17V0',
    capeMarker: 'M-95 0Q-43 -20 0 -2Q44 -15 95 0M-12 0V-94L30 -72L-12 -57M-44 0V-34Q-22 -43 -8 -29M54 0V-39L69 -28L54 -17'
  };

  const route = [
    ['hoanKiem', 'khueVan'], [], ['phoHienTemple'], ['opera'],
    ['halong', 'mine'], [], ['waterfall'], ['communal'],
    ['fanSiPan'], ['terraces'], ['victoryMonument'], ['terraces'],
    ['tea'], ['hungTemple'], ['tamCoc'], ['citadel'], ['vinhSquare'],
    ['citadel'], ['citadel'], ['ngoMon'], ['dragonBridge'], ['island'],
    ['lake'], ['longhouse'], ['ponagar'], ['dalatStation'],
    ['riverBridge'], ['cauDai'], ['benThanh'], ['lotus'],
    ['riverBridge'], ['floatingMarket'], ['pagoda'], ['capeMarker']
  ];
  const cached = new Map();
  function draw(ctx, view, accept = () => true) {
    const segment = 1700, first = Math.max(0, Math.floor(view.d / segment) - 1);
    ctx.save();ctx.lineCap = 'round';ctx.lineJoin = 'round';
    // Keep every landmark stroke above the single ground line, including
    // paths that contain water ripples or a baseline below their origin.
    ctx.beginPath();ctx.rect(0, 0, view.width, view.ground);ctx.clip();
    for (let i = first; i <= Math.floor(view.d / segment) + 2; i++) {
      const icons = route[i % route.length];
      for (let j = 0; j < icons.length; j++) {
        // Two illustrations in one province are spaced out; the following
        // province is left empty so no view can contain three landmarks.
        const world = i * segment + j * 1200;
        if (view.caves.some(c => world >= c.start && world <= c.end)) continue;
        const x = 650 + (world - view.d) * .45;
        if (x < -130 || x > view.width + 130) continue;
        if (!accept(x, 100)) continue;
        // Two landmarks in one province may trade places on the next run;
        // each illustration remains within its actual province.
        const icon = icons.length === 2 && view.variant ? icons[1-j] : icons[j];
        const path = shapes[icon], size = j ? .76 : .95;
        ctx.save();ctx.translate(x, view.ground);ctx.scale(size, size);
        // A landmark is secondary scenery: keep its visible stroke as thin as
        // the one-pixel ground line even when this illustration is scaled.
        ctx.strokeStyle = '#bbc0c3';ctx.lineWidth = 1 / size;
        let outline = cached.get(path);
        if (!outline) {outline = new Path2D(path);cached.set(path, outline)}
        ctx.stroke(outline);
        ctx.restore();
      }
    }
    ctx.restore();
  }
  window.DinoLandmarks = Object.freeze({draw, route});
}());
