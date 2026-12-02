(function () {
  'use strict';

  // Outdoor flight shares the cave's world coordinates, but never adds a roof.
  // Gate centers are safe body-center targets for the existing auto-flight item.
  var GROUND = 310;
  var TAU = Math.PI * 2;
  var clamp = function (n, a, b) { return Math.max(a, Math.min(b, n)); };
  var hash = function (n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  function surfaceY(world, kind, start, ground) {
    ground = ground == null ? GROUND : ground;
    var z = world - start;
    if (kind === 'swamp') {
      return ground - 34 + 2.2 * Math.sin(z / 67) + 1.1 * Math.sin(z / 23);
    }
    if (kind === 'volcano') {
      var cell = Math.floor(z / 48), t = z / 48 - cell;
      var a = 31 + hash(cell + 71) * 9;
      var b = 31 + hash(cell + 72) * 9;
      return ground - (a + (b - a) * t);
    }
    return ground;
  }

  function hullFor(gate, biome) {
    var w = gate.width, y = gate.top, b = gate.bottom, h = b - y;
    if (gate.kind === 'floor') {
      if (biome === 'swamp') {
        return [[0, b], [w * .08, y + 28], [w * .23, y + 5],
          [w * .66, y], [w * .88, y + 18], [w, b]];
      }
      return [[0, b], [w * .06, y + 36], [w * .32, y + 4],
        [w * .58, y], [w * .88, y + 26], [w, b]];
    }
    if (biome === 'swamp') {
      return [[0, y + h * .30], [w * .13, y + 5], [w * .69, y],
        [w * .94, y + h * .18], [w, y + h * .65],
        [w * .85, b - 3], [w * .23, b], [w * .04, y + h * .78]];
    }
    return [[0, y + h * .39], [w * .19, y + h * .08],
      [w * .58, y], [w * .92, y + h * .23], [w, y + h * .66],
      [w * .73, b], [w * .23, b - 5], [w * .04, y + h * .78]];
  }

  function buildRoute(options) {
    var kind = options.kind, start = options.start, end = options.end;
    if ((kind !== 'swamp' && kind !== 'volcano') || !(end > start)) return [];
    // The host owns all gameplay randomness. A constant fallback also keeps
    // standalone previews reproducible without introducing a second RNG.
    var random = typeof options.random === 'function' ? options.random : function () { return .5; };
    var next = function () { return clamp(Number(random()) || 0, 0, 1); };
    var level = clamp(Number(options.level) || 0, 0, 8);
    var gates = [], pos = start + 940 + next() * 75, index = 0, airIndex = 0;
    while (pos < end - 650) {
      var floating = index >= 2 && index % 2 === 0;
      var width = kind === 'swamp' ? (floating ? 112 : 86) + next() * 20 : 82 + next() * 22;
      if (pos + width > end - 650) break;
      var top, bottom, center, route = 'over';
      if (floating) {
        var high = airIndex % 3 !== 2;
        if (high) {
          top = (kind === 'swamp' ? 34 : 24) + next() * 12;
          bottom = top + (kind === 'swamp' ? 60 : 70) + next() * 8;
          center = Math.max(183, bottom + 58);
          route = 'under';
        } else {
          top = 130 + next() * 10;
          bottom = top + 50 + next() * 7;
          center = top - 49;
        }
        airIndex++;
      } else {
        top = (index < 2 ? 201 : 190) + next() * 15;
        bottom = GROUND;
        center = top - 59;
      }
      var gate = {
        kind: floating ? 'air' : 'floor', biome: kind,
        pos: pos, width: width, top: top, bottom: bottom,
        center: center, route: route, passed: false, seed: next() * 10000
      };
      gate.hull = hullFor(gate, kind);
      gates.push(gate);
      // At the maximum 8px/frame pace this still gives over 1.3 seconds
      // between leading edges, with room to change height after each gate.
      pos += Math.max(650, 720 - level * 12) + next() * 65;
      index++;
    }
    return gates;
  }

  function hitsGate(gate, rect, cameraD) {
    var x = gate.pos - cameraD;
    // Small inset prevents a one-pixel brush against the drawing from killing.
    var left = rect.left + 2, right = rect.right - 2;
    var top = rect.top + 3, bottom = rect.bottom - 3;
    if (right <= x || left >= x + gate.width || bottom <= gate.top || top >= gate.bottom) return false;
    var hull = gate.hull || hullFor(gate, gate.biome || 'volcano');
    // Separating-axis test uses the same faceted outline that is drawn below.
    // This avoids invisible rectangular hitboxes around slanted rock corners.
    for (var i = 0; i < hull.length; i++) {
      var a = hull[i], b = hull[(i + 1) % hull.length];
      var nx = -(b[1] - a[1]), ny = b[0] - a[0];
      var minPoly = Infinity, maxPoly = -Infinity;
      for (var j = 0; j < hull.length; j++) {
        var value = (hull[j][0] + x) * nx + hull[j][1] * ny;
        minPoly = Math.min(minPoly, value); maxPoly = Math.max(maxPoly, value);
      }
      var minRect = (nx >= 0 ? left : right) * nx + (ny >= 0 ? top : bottom) * ny;
      var maxRect = (nx >= 0 ? right : left) * nx + (ny >= 0 ? bottom : top) * ny;
      if (maxRect <= minPoly || minRect >= maxPoly) return false;
    }
    return true;
  }

  function polygon(ctx, points, fill, stroke, weight) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (var i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = weight || 1; ctx.stroke(); }
  }

  function line(ctx, points, color, weight) {
    ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
    for (var i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.strokeStyle = color; ctx.lineWidth = weight || 1; ctx.stroke();
  }

  function ellipse(ctx, x, y, rx, ry, color) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fillStyle = color; ctx.fill();
  }

  function drawTerrain(ctx, options) {
    var kind = options.kind, start = options.start, end = options.end;
    var d = options.d, width = options.width, ground = options.ground == null ? GROUND : options.ground;
    var left = Math.max(0, start - d), right = Math.min(width, end - d);
    if (left >= right) return;
    var swamp = kind === 'swamp';
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.rect(left, 0, right - left, ground); ctx.clip();
    var outline = [[left, ground]];
    for (var x = left; x < right; x += 4) outline.push([x, surfaceY(x + d, kind, start, ground)]);
    outline.push([right, surfaceY(right + d, kind, start, ground)], [right, ground]);
    polygon(ctx, outline, swamp ? '#929993' : '#7d8186');
    line(ctx, outline.slice(1, -1), swamp ? '#6d786e' : '#64696f', 1.3);

    if (swamp) {
      // Water has moving highlights, while its collision surface stays fixed.
      var flow = Math.sin((options.time || 0) * .04) * 2;
      for (var cell = Math.floor((d - start) / 88) - 1; cell <= Math.ceil((d + width - start) / 88); cell++) {
        var wx = start + cell * 88 + hash(cell + 12) * 28;
        var sx = wx - d, y = surfaceY(wx, kind, start, ground);
        line(ctx, [[sx - 14 + flow, y + 8], [sx + 11 + flow, y + 8]], '#bac0ba', 1.4);
        line(ctx, [[sx + 15 - flow, y + 20], [sx + 30 - flow, y + 20]], '#7b857d', 1.3);
        if (hash(cell + 28) < .42) {
          var h = 14 + hash(cell + 51) * 12;
          line(ctx, [[sx + 36, y + 3], [sx + 34, y - h]], '#818d7f', 1.4);
          line(ctx, [[sx + 35, y - h * .35], [sx + 28, y - h * .7]], '#818d7f', 1.2);
          line(ctx, [[sx + 35, y - h * .55], [sx + 42, y - h * .84]], '#818d7f', 1.2);
        }
        if (hash(cell + 99) > .68) {
          ellipse(ctx, sx - 21, y + 17, 8, 2.4, '#788675');
          line(ctx, [[sx - 23, y + 16], [sx - 19, y + 18]], '#aeb6aa', .8);
        }
      }
    } else {
      for (var c = Math.floor((d - start) / 78) - 1; c <= Math.ceil((d + width - start) / 78); c++) {
        var world = start + c * 78 + hash(c + 8) * 12;
        var px = world - d, sy = surfaceY(world, kind, start, ground);
        polygon(ctx, [[px, sy + 3], [px + 18, sy + 7], [px + 32, ground], [px + 11, ground]], '#747980');
        line(ctx, [[px + 28, sy + 3], [px + 21, sy + 13], [px + 29, sy + 22], [px + 23, ground]], '#60666d', 1.25);
        if (hash(c + 37) > .7) {
          line(ctx, [[px + 54, sy + 16], [px + 60, sy + 21], [px + 56, sy + 28]], '#b39b77', 1.3);
        }
      }
    }
    ctx.restore();
  }

  function drawGate(ctx, gate, options) {
    var x = gate.pos - options.d, w = gate.width;
    if (x + w < -10 || x > (options.width || 925) + 10) return;
    var kind = options.kind || gate.biome, swamp = kind === 'swamp';
    var top = gate.top, bottom = gate.bottom, h = bottom - top;
    var hull = gate.hull || hullFor(gate, kind);
    ctx.save(); ctx.translate(x, 0); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    polygon(ctx, hull, swamp ? '#808983' : '#7d8186', swamp ? '#66716a' : '#676c72', 1.2);
    // Facets and bark are clipped to the collider's exact visible silhouette.
    ctx.save(); ctx.beginPath(); ctx.moveTo(hull[0][0], hull[0][1]);
    for (var i = 1; i < hull.length; i++) ctx.lineTo(hull[i][0], hull[i][1]);
    ctx.closePath(); ctx.clip();
    if (swamp) {
      if (gate.kind === 'floor') {
        polygon(ctx, [[0, bottom], [w * .16, top + 20], [w * .36, top], [w * .31, bottom]], '#6e7971');
        ellipse(ctx, w * .45, top + 12, w * .23, 7, '#a6ada5');
        line(ctx, [[w * .31, top + 12], [w * .57, top + 10]], '#7b867b', 1.4);
        line(ctx, [[w * .54, top + 30], [w * .49, top + 54], [w * .56, top + 72]], '#68766b', 1.4);
        line(ctx, [[w * .77, top + 28], [w * .72, bottom - 20], [w * .86, bottom]], '#a0a99e', 1.2);
        polygon(ctx, [[w * .14, bottom], [w * .25, bottom - 28], [w * .39, bottom]], '#66736a');
      } else {
        polygon(ctx, [[0, top + h * .56], [w, top + h * .4], [w, bottom], [0, bottom]], '#707d73');
        ellipse(ctx, w * .11, top + h * .5, w * .08, h * .33, '#9ba698');
        ctx.beginPath(); ctx.ellipse(w * .11, top + h * .5, w * .045, h * .21, -.1, 0, TAU);
        ctx.strokeStyle = '#74816f'; ctx.lineWidth = 1.2; ctx.stroke();
        line(ctx, [[w * .26, top + h * .28], [w * .57, top + h * .22], [w * .85, top + h * .31]], '#a5aea1', 1.4);
        line(ctx, [[w * .32, top + h * .67], [w * .64, top + h * .61], [w * .8, top + h * .7]], '#596b5f', 1.3);
      }
    } else {
      polygon(ctx, [[0, bottom], [w * .08, top + h * .25], [w * .45, top], [w * .37, bottom]], '#686e76');
      polygon(ctx, [[w * .19, top + h * .08], [w * .58, top], [w * .91, top + h * .23], [w * .52, top + h * .32]], '#969b9f');
      line(ctx, [[w * .6, top + h * .29], [w * .51, top + h * .5], [w * .65, top + h * .68]], '#565f68', 1.4);
      if (gate.kind === 'floor') {
        line(ctx, [[w * .75, bottom - 12], [w * .65, bottom - 28], [w * .7, bottom - 41]], '#ae9778', 1.3);
      }
    }
    ctx.restore();
    // Thin wind marks communicate a floating obstacle without adding particles
    // or changing its position/collision during a player's approach.
    if (gate.kind === 'air') {
      line(ctx, [[w * .21, bottom + 13], [w * .48, bottom + 13]], '#ced2cf', 1);
      line(ctx, [[w * .56, bottom + 19], [w * .73, bottom + 19]], '#d7d9d6', 1);
    }
    ctx.restore();
  }

  function drawBackdrop(ctx, options, accept) {
    var kind = options.kind, start = options.start, end = options.end, d = options.d, width = options.width;
    var ground = options.ground == null ? GROUND : options.ground;
    var left = Math.max(0, start - d), right = Math.min(width, end - d);
    if (left >= right) return;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.rect(left, 0, right - left, ground); ctx.clip();
    // Landmark line art sits on the local terrain, behind the obstacles.
    for (var c = Math.floor((d - start) / 750) - 1; c <= Math.ceil((d + width - start) / 750); c++) {
      var world = start + c * 750 + 80 + hash(c + 41) * 110;
      var x = world - d, base = surfaceY(world, kind, start, ground) - 2;
      var half = kind === 'swamp' ? 28 : 85;
      if (x + half <= left || x - half >= right || (accept && !accept(x, half))) continue;
      if (options.kind === 'swamp') {
        // A single lotus is one background object in the shared viewport budget.
        var flower = base - 29 - hash(c * 5 + 8) * 18;
        line(ctx, [[x, base], [x, flower + 9]], '#bbc9bf', 1.5);
        line(ctx, [[x - 13, flower + 7], [x - 8, flower - 4], [x, flower + 4], [x + 8, flower - 4], [x + 13, flower + 7], [x, flower + 10], [x - 13, flower + 7]], '#b4c3b8', 1.4);
      } else {
        // Quảng Ninh: mine headframe, ore conveyor and dark coal piles.
        line(ctx, [[x - 66, base], [x - 22, base - 12], [x + 6, base - 7], [x + 23, base]], '#c3c7c9', 1.4);
        line(ctx, [[x - 29, base], [x - 29, base - 70], [x + 7, base - 70], [x + 7, base]], '#bbc0c3', 1.7);
        line(ctx, [[x - 34, base - 70], [x - 11, base - 94], [x + 12, base - 70]], '#bbc0c3', 1.7);
        line(ctx, [[x - 27, base - 69], [x + 5, base - 4]], '#d0d3d5', 1.2);
        line(ctx, [[x + 7, base - 47], [x + 69, base - 16], [x + 69, base - 8], [x + 7, base - 39]], '#c5c9cb', 1.5);
        line(ctx, [[x + 53, base - 18], [x + 53, base]], '#c5c9cb', 1.3);
      }
    }
    ctx.restore();
  }

  window.DinoOutdoor = Object.freeze({
    buildRoute: buildRoute, surfaceY: surfaceY, hitsGate: hitsGate,
    drawTerrain: drawTerrain, drawGate: drawGate, drawBackdrop: drawBackdrop
  });
}());
