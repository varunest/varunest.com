// The home lab post's pictures, drawn as one transit map system.
// Green is a change on its way in, blue is private access, coral is public access.
const change = "var(--change)", priv = "var(--private)", pub = "var(--public)";

/** A drawing surface. `u` scales strokes and stations to the canvas. */
function map(u = 1) {
  const out = [];
  const text = (t, x, y, size = 38, cls = "", anchor = "start") => out.push(`<text x="${x}" y="${y}" font-size="${size}" class="${cls}" text-anchor="${anchor}">${t}</text>`);
  const line = (d, colour) => {
    for (const [c, w] of [["var(--card)", 34], [colour, 22]]) out.push(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w * u}" stroke-linejoin="round" stroke-linecap="round"/>`);
  };
  const zone = (x, y, w, h) => out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(--pill)"/>`);
  const stop = (x, y) => out.push(`<circle cx="${x}" cy="${y}" r="${17 * u}" fill="var(--card)" stroke="var(--ink)" stroke-width="${6 * u}"/>`);
  /** Where a trip waits for Varun. */
  const yes = (x, y, k = 1) => out.push(`<circle cx="${x}" cy="${y}" r="${44 * u * k}" fill="var(--card)" stroke="var(--ink)" stroke-width="${9 * u * k}"/><circle cx="${x}" cy="${y}" r="${17 * u * k}" fill="${pub}"/>`);
  /** An interchange, `h` tall or `w` wide. */
  const hub = (x, y, w = 60, h = 60) => out.push(`<rect x="${x - (w * u) / 2}" y="${y - (h * u) / 2}" width="${w * u}" height="${h * u}" rx="${30 * u}" fill="var(--card)" stroke="var(--ink)" stroke-width="${9 * u}"/>`);
  const chevron = (x, y, dir) => out.push(`<path d="M${x - 4 * dir} ${y - 7}l${8 * dir} 7l${-8 * dir} 7" fill="none" stroke="var(--card)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`);
  return { out, text, line, zone, stop, yes, hub, chevron };
}

function hero() {
  const m = map(1.25);
  m.zone(860, 520, 550, 280);
  m.line("M250 210H600Q660 210 702 252L818 368Q860 410 860 470V560Q860 620 920 620H1270", change);
  m.line("M250 666H1270", priv);
  m.stop(250, 210); m.text("I ask", 224, 296, 52);
  m.stop(520, 210); m.text("Plan", 520, 296, 52, "", "middle");
  m.yes(760, 310, 1.35); m.text("My yes", 856, 300, 84, "b");
  m.stop(250, 666); m.text("My devices", 224, 766, 52);
  m.hub(980, 643, 60, 96); m.text("NAS", 980, 766, 52, "b", "middle");
  m.hub(1270, 643, 60, 96); m.text("Raspberry Pi", 1382, 766, 52, "b", "end");
  return m.out;
}

function whatRunsWhere() {
  const m = map();
  m.zone(60, 300, 640, 760); m.zone(720, 300, 420, 540);
  m.line("M120 100H1000Q1080 100 1080 180V350Q1080 430 1000 430H160", priv);
  m.line("M160 430V990", priv); m.line("M758 430V730", priv);
  m.stop(120, 100); m.text("Docker", 103, 170);
  m.stop(480, 100); m.text("Portainer", 480, 170, 38, "", "middle");
  m.stop(850, 100); m.text("Tailscale", 850, 170, 38, "", "middle");
  m.text("On both machines", 1040, 250, 38, "b private", "end");
  m.hub(160, 430); m.text("NAS", 126, 372, 54, "b");
  m.hub(758, 430); m.text("Raspberry Pi", 736, 372, 48, "b");
  [["Immich", "photos"], ["Plex", "films, TV, music"], ["Paperless-ngx", "documents"], ["Calibre-Web", "ebooks"], ["Audiobookshelf", "audiobooks"], ["Homepage", "dashboard"]].forEach(([app, what], i) => {
    const y = 540 + i * 90;
    m.stop(160, y); m.text(app, 200, y + 13, 37); m.text(what, 676, y + 13, 36, "s", "end");
  });
  [["Home Assistant", "lights, TV, routines"], ["MCP gateway", "my tools for Claude"]].forEach(([app, what], i) => {
    const y = 540 + i * 190;
    m.stop(758, y); m.text(app, 796, y + 13, 37); m.text(what, 796, y + 61, 36, "s");
  });
  return m.out;
}

function howAChangeShips() {
  const m = map();
  m.line("M120 100H880Q950 100 995 145L1035 185Q1080 230 1080 300V500Q1080 570 1035 615L1025 625Q980 670 910 670H200Q120 670 120 750V880Q120 960 200 960H1040", change);
  m.stop(120, 100); m.text("I ask", 103, 170);
  m.stop(400, 100); m.text("Inspect", 400, 170, 38, "", "middle");
  m.stop(700, 100); m.text("Plan", 683, 170, 38, "b");
  ["What changes", "Data at risk", "How we’ll check it", "How to roll back"].forEach((t, i) => m.text(t, 683, 222 + i * 48, 36, "s"));
  m.yes(1080, 480); m.text("My yes", 1008, 490, 64, "b", "end"); m.text("everything waits here", 1008, 542, 36, "s", "end");
  [["Write", 880], ["Verify", 620], ["Review", 360]].forEach(([t, x]) => { m.stop(x, 670); m.text(t, x, 740, 38, "", "middle"); });
  m.stop(120, 815); m.text("Pull request", 162, 828);
  [["Merge", 320], ["Redeploy", 680], ["Check", 1040]].forEach(([t, x]) => { m.stop(x, 960); m.text(t, x, 1030, 38, "", "middle"); });
  return m.out;
}

function privateByDefault() {
  const m = map();
  m.zone(660, 60, 480, 540);
  m.text("Home", 1108, 122, 48, "b", "end");
  m.line("M120 230H760", priv); m.line("M120 440H760", pub);
  m.stop(120, 230); m.text("My devices", 103, 180, 44, "b"); m.text("Private network", 103, 296, 38, "private");
  m.hub(760, 230); m.text("My apps", 814, 226, 44, "b"); m.text("private addresses", 814, 274, 36, "s");
  m.stop(120, 440); m.text("The internet", 103, 390, 44, "b"); m.text("Tunnel, opened from inside", 103, 506, 38, "public");
  for (const x of [260, 400, 540]) m.chevron(x, 440, -1);
  m.stop(760, 440); m.text("A few things", 814, 436, 44, "b"); m.text("each with its", 814, 484, 36, "s"); m.text("own check", 814, 528, 36, "s");
  return m.out;
}

function card() {
  const m = map(0.95);
  m.zone(700, 400, 436, 170);
  ["My home lab", "runs on pull", "requests"].forEach((t, i) => m.text(t, 64, 132 + i * 76, 74, "head"));
  m.text("varunest.com", 64, 570, 28);
  m.line("M730 90H920Q970 90 1005 125L1025 145Q1060 180 1060 230V390Q1060 440 1010 440H780", change);
  m.stop(730, 90); m.text("I ask", 714, 152, 36);
  m.stop(890, 90); m.text("Plan", 890, 152, 36, "", "middle");
  m.yes(1060, 280); m.text("My yes", 1000, 294, 54, "b", "end");
  m.hub(1000, 440); m.text("Pi", 1000, 524, 38, "b", "middle");
  m.hub(780, 440); m.text("NAS", 780, 524, 38, "b", "middle");
  return m.out;
}

/** name, drawing size, scale, drawing */
export const maps = [
  ["hero", 1600, 900, 1, hero],
  ["what-runs-where", 1200, 1120, 2, whatRunsWhere],
  ["how-a-change-ships", 1200, 1090, 2, howAChangeShips],
  ["private-by-default", 1200, 660, 2, privateByDefault],
  ["og", 1200, 630, 1, card],
];
