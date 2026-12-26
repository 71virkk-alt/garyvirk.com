// One schematic per project on an 800 x 450 field. Cards show the whole field.
// Lab pages crop it to 16:7, so everything sits between y = 55 and y = 395.
//
// A lab drawing has one layer per recorded state, named after the states in
// projects.ts. The workbench on a lab page shows them one at a time. A card
// shows the fault layers, then the fixed layer. Coral is a fault or a risk,
// green is a result recorded after the change. Guides have no states and use slate.
//
// Addresses, ports, and names come from the published lab records. detail()
// text only appears when the drawing is wide enough to read it.

type Layer = {
  /** Wires and pulses, drawn behind the boxes. */
  under: string;
  /** Marks and labels, drawn over the boxes. */
  over: string;
};

type Cover = {
  /** Description of the drawing as first shown. */
  label: string;
  /** One line under a card for each state, kept to the same length. Labs only. */
  before?: string;
  after?: string;
  /** Shared by every state. */
  wires?: string;
  nodes: string;
  states?: Record<string, Layer>;
  /** The layers a card shows for the fault and for the fix. */
  card?: { fault: string[]; fixed: string };
};

type Tone = "" | "bad" | "good" | "quiet";

const text = (x: number, y: number, value: string, tone: Tone = "", anchor = "middle") =>
  `<text class="t ${tone}" x="${x}" y="${y}" dy=".35em" text-anchor="${anchor}">${value}</text>`;
const detail = (x: number, y: number, value: string, tone: Tone = "quiet", anchor = "middle") =>
  `<text class="d ${tone}" x="${x}" y="${y}" dy=".35em" text-anchor="${anchor}">${value}</text>`;
const wire = (d: string, tone: Tone = "", dashed = false) =>
  `<path class="w ${tone}${dashed ? " dash" : ""}" d="${d}"/>`;
const bad = (d: string) => wire(d, "bad", true);
const good = (d: string) => wire(d, "good");
const frame = (x: number, y: number, w: number, h: number, kind = "n") =>
  `<rect class="${kind}" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
/** A named box with a lit top edge. The detail sits under the name when there is room for it. */
const node = (x: number, y: number, w: number, h: number, name: string, small = "", kind = "n") => {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const label = `<text class="t${small ? " up" : ""}" x="${cx}" y="${cy}" dy=".35em" text-anchor="middle">${name}</text>`;
  const edge = kind === "n" ? `<path class="lit" d="M${x + 8} ${y + 1}H${x + w - 8}"/>` : "";
  return frame(x, y, w, h, kind) + edge + label + (small.trim() ? detail(cx, cy + 15, small) : "");
};
/** A right-angled wire with rounded corners. */
const elbow = (x1: number, y1: number, xm: number, y2: number, x2: number) => {
  const r = 12;
  const v = Math.sign(y2 - y1) * r;
  return `M${x1} ${y1}H${xm - r}Q${xm} ${y1} ${xm} ${y1 + v}V${y2 - v}Q${xm} ${y2} ${xm + r} ${y2}H${x2}`;
};
const badge = (x: number, y: number, tone: Tone, mark: string) =>
  `<g class="badge ${tone}"><circle cx="${x}" cy="${y}" r="15"/><path d="M${x} ${y}${mark}"/></g>`;
const stop = (x: number, y: number, tone: Tone = "bad") => badge(x, y, tone, "m-5-5l10 10m0-10l-10 10");
const pass = (x: number, y: number, tone: Tone = "good") => badge(x, y, tone, "m-6 0l4.5 4.5l8-9");
/** An exclamation mark: nothing stopped here, but it should not be here. */
const risk = (x: number, y: number) => badge(x, y, "bad", "m0-7v8m0 6v.01");

/** Length of a path made of M, H, V, and Q, with corners counted as straight. */
const lengthOf = (d: string) => {
  let [x, y, total] = [0, 0, 0];
  for (const [, command, values] of d.matchAll(/([MHVQ])([^MHVQ]*)/g)) {
    const n = values.trim().split(/[\s,]+/).map(Number);
    const [nx, ny] = command === "H" ? [n[0], y] : command === "V" ? [x, n[0]] : n.slice(-2);
    if (command !== "M") total += Math.hypot(nx - x, ny - y);
    [x, y] = [nx, ny];
  }
  return Math.round(total);
};
/** One short pulse that travels the path once. It must be a single unbroken path. */
const pulse = (d: string, tone: Tone = "") => `<path class="pulse ${tone}" style="--l:${lengthOf(d)}" d="${d}"/>`;

const layer = (under: string, over = ""): Layer => ({ under, over });

// The DHCP exchange: messages one under the other, client at 170, server at 630.
const row = (index: number) => 172 + index * 52;
const ask = (index: number, tone: Tone = "") => wire(`M170 ${row(index)}H622M611 ${row(index) - 9}l12 9-12 9`, tone);
const reply = (index: number, tone: Tone = "", from = 630) =>
  wire(`M${from} ${row(index)}H178M189 ${row(index) - 9}l-12 9 12 9`, tone);
const said = (index: number, value: string, tone: Tone = "", x = 400) => text(x, row(index) - 19, value, tone);

// Row name, frame widths, the frames that explain the fault, and what they said.
// Two ARP replies are needed to see two owners of one address.
const packetRows = [
  { id: "dns", name: "DNS", widths: [60, 120, 70, 100], marked: [1], before: "NXDOMAIN", after: "A record" },
  { id: "tcp", name: "TCP", widths: [100, 50, 130, 70], marked: [3], before: "Reset", after: "No reset" },
  { id: "arp", name: "ARP", widths: [80, 95, 95, 80], marked: [1, 2], before: "2 MACs", after: "1 MAC" },
  { id: "mtu", name: "MTU", widths: [130, 90, 50, 80], marked: [0], before: "ICMP 3/4", after: "Delivered" }
].map((row, index) => {
  const y = 70 + index * 86;
  const starts = row.widths.map((_, at) => 165 + row.widths.slice(0, at).reduce((sum, width) => sum + width + 12, 0));
  const marks = (kind: string) => row.marked.map((at) => frame(starts[at], y, row.widths[at], 52, kind)).join("");
  return {
    id: row.id,
    base: text(55, y + 26, row.name, "", "start") + row.widths.map((size, i) => frame(starts[i], y, size, 52)).join(""),
    fault: layer("", pulse(`M136 ${y + 26}H${starts[row.marked[0]] + 6}`, "bad") + marks("o solid bad") + text(745, y + 26, row.before, "bad", "end")),
    fixed: pulse(`M136 ${y + 26}H515`, "good") + marks("o good") + text(745, y + 26, row.after, "good", "end")
  };
});

// Expected address, device, found address. Same order as expected-inventory.json.
const inventoryColumns = [
  { expected: ".1", device: "edge-router", found: ".1" },
  { expected: ".20", device: "workstation", found: ".21" },
  { expected: ".30", device: "backup-nas", found: ".30" },
  { expected: ".50", device: "office-printer", found: "" } // did not answer the scan
].map((column, index) => ({ ...column, x: 55 + index * 140, same: column.expected === column.found }));
const inventoryAll = (tone: Tone) =>
  layer(
    inventoryColumns.map(({ x }) => wire(`M${x + 65} 176V268`, tone) + pulse(`M${x + 65} 170V280`, tone)).join(""),
    inventoryColumns.map(({ x, expected, device, same }) => node(x, 268, 130, 76, expected, device, same || !tone ? "n" : `n ${tone}`)).join("") +
      text(745, 374, "0 findings", tone || "quiet", "end")
  );

const lookup = elbow(230, 225, 300, 320, 550);
const service = elbow(230, 225, 300, 130, 550);

export const covers: Record<string, Cover> = {
  "not-found": {
    label: "A request stops before it reaches the page",
    wires: wire("M250 225H385") + bad("M415 225H550") + pulse("M240 225H400", "bad"),
    nodes: node(60, 180, 190, 90, "You") + node(550, 180, 190, 90, "This page", "", "n ghost") + stop(400, 225)
  },
  "windows-endpoint-readiness": {
    label: "A PC reaches a service by address, but looking up its name gets no answer",
    before: "Answers by IP, not by name.",
    after: "The name resolves again.",
    nodes:
      text(425, 98, "TCP 8443", "quiet") +
      node(50, 180, 180, 90, "PC", "Windows 11") + node(550, 85, 200, 90, "Service", "192.0.2.10") +
      node(550, 275, 200, 90, "DNS", "service.example.test"),
    states: {
      "dns-fault": layer(
        wire(service) + wire(elbow(230, 225, 300, 320, 410)) + bad("M440 320H550") + pulse(elbow(220, 225, 300, 320, 425), "bad"),
        stop(425, 320) + text(425, 368, "No answer", "bad")
      ),
      "wrong-network": layer(
        bad("M288 225Q300 225 300 213V142Q300 130 312 130H550") + bad("M288 225Q300 225 300 237V308Q300 320 312 320H550") +
          pulse("M200 225H262", "bad"),
        stop(262, 225) + text(330, 225, "Gateway unreachable", "bad", "start")
      ),
      retest: layer(
        wire(service) + good(lookup) + pulse(elbow(220, 225, 300, 320, 562), "good"),
        pass(425, 320) + text(425, 368, "A 192.0.2.10", "good")
      )
    },
    card: { fault: ["dns-fault"], fixed: "retest" }
  },
  "network-access-control": {
    // Rule order and wording follow USERS_IN and GUESTS_IN in cli-transcript.md.
    label: "User traffic stops at a deny rule in an access list before it reaches the server",
    before: "The deny is read first.",
    after: "The permit matches again.",
    wires: wire("M200 336H280") + wire("M520 336H600", "", true),
    nodes:
      frame(280, 92, 240, 152) + detail(280, 76, "USERS_IN", "quiet", "start") + detail(280, 282, "GUESTS_IN", "quiet", "start") +
      node(50, 92, 150, 76, "Users", "10.20.10.0/24") + node(600, 92, 150, 76, "Server", "10.20.30.80:443") +
      node(50, 298, 150, 76, "Guests", "10.20.40.0/24") + node(280, 298, 240, 76, "Deny admin") +
      node(600, 298, 150, 76, "Admin", "10.20.20.0/24"),
    states: {
      baseline: layer(
        wire("M200 130H280M520 130H600") + pulse("M190 130H612"),
        frame(280, 92, 240, 76, "o") + text(400, 130, "Permit 443") + text(400, 206, "Permit DNS", "quiet") + pass(560, 130, "quiet")
      ),
      "inserted-fault": layer(
        wire("M200 130H225") + bad("M520 130H600") + pulse("M190 130H240", "bad"),
        frame(280, 92, 240, 76, "o bad") + text(400, 130, "Deny 443", "bad") + text(400, 206, "Permit 443", "quiet") + stop(240, 130) + text(266, 200, "Blocked", "bad", "end")
      ),
      correction: layer(
        good("M200 130H280M520 130H600") + pulse("M190 130H612", "good"),
        frame(280, 92, 240, 76, "o good") + text(400, 130, "Permit 443", "good") + text(400, 206, "Permit DNS", "quiet") + pass(560, 130)
      )
    },
    card: { fault: ["inserted-fault"], fixed: "correction" }
  },
  "dhcp-failure-isolation": {
    label: "A client sends a DHCP discover and no offer comes back",
    before: "No offer comes back.",
    after: "One server, a clean lease.",
    wires: wire("M170 122V450M630 122V450", "quiet"),
    nodes: node(80, 58, 180, 64, "Client") + node(540, 58, 180, 64, "Server", "198.51.100.2"),
    states: {
      "no-offer": layer(
        ask(0) + bad(`M630 ${row(1)}H416`) + pulse(`M170 ${row(0)}H630V${row(1)}H400`, "bad"),
        said(0, "Discover") + stop(400, row(1)) + text(400, row(1) + 46, "No offer", "bad")
      ),
      "wrong-options": layer(
        ask(0) + reply(1, "bad") + ask(2) + reply(3, "bad") + pulse(`M170 ${row(0)}H630V${row(1)}H170V${row(2)}H630V${row(3)}H170`, "bad"),
        said(0, "Discover") + said(1, "Offer, wrong router", "bad") + said(2, "Request") + said(3, "Ack, wrong router", "bad") + stop(170, row(3))
      ),
      "two-servers": layer(
        wire("M420 122V450", "quiet") + ask(0) + reply(1) + reply(2, "bad", 420) + ask(3) + reply(4) +
          pulse(`M170 ${row(0)}H630V${row(1)}H170V${row(3)}H630V${row(4)}H170`),
        node(330, 58, 180, 64, "Server 2", "198.51.100.3", "n bad") + said(0, "Discover", "", 295) + said(1, "Offer", "", 295) +
          said(2, "Second offer", "bad", 295) + said(3, "Request", "", 295) + said(4, "Ack", "", 295) + risk(420, row(2)) + pass(170, row(4), "quiet")
      ),
      retest: layer(
        ask(0, "good") + reply(1, "good") + ask(2, "good") + reply(3, "good") +
          pulse(`M170 ${row(0)}H630V${row(1)}H170V${row(2)}H630V${row(3)}H170`, "good"),
        said(0, "Discover", "good") + said(1, "Offer", "good") + said(2, "Request", "good") + said(3, "Ack", "good")
      )
    },
    card: { fault: ["no-offer"], fixed: "retest" }
  },
  "packet-triage-library": {
    label: "Four packet captures with the frames that show each fault marked",
    before: "Four faults, four captures.",
    after: "Each retest is clean.",
    nodes: packetRows.map((row) => row.base).join(""),
    states: {
      ...Object.fromEntries(packetRows.map((row) => [row.id, row.fault])),
      retest: layer("", packetRows.map((row) => row.fixed).join(""))
    },
    card: { fault: packetRows.map((row) => row.id), fixed: "retest" }
  },
  "network-inventory-drift": {
    label: "Expected devices compared with the devices found on the network",
    before: "4 findings on 3 devices.",
    after: "No differences left.",
    nodes:
      text(55, 70, "Expected", "quiet", "start") + text(55, 374, "Found", "quiet", "start") +
      inventoryColumns.map(({ x, expected, device }) => node(x, 100, 130, 76, expected, device)).join(""),
    states: {
      baseline: inventoryAll(""),
      differences: layer(
        inventoryColumns
          .map(({ x, same }) => (same ? wire(`M${x + 65} 176V268`) : bad(`M${x + 65} 176V268`)) + pulse(`M${x + 65} 170V${same ? 280 : 222}`, same ? "" : "bad"))
          .join(""),
        inventoryColumns
          .map(({ x, device, found, same }) =>
            node(x, 268, 130, 76, found || "None", device, same ? "n" : found ? "n bad" : "n bad ghost") + (same ? "" : stop(x + 65, 222))
          )
          .join("") +
          node(615, 268, 130, 76, ".60", "not listed", "n bad") + text(745, 374, "4 findings", "bad", "end")
      ),
      retest: inventoryAll("good")
    },
    card: { fault: ["differences"], fixed: "retest" }
  },
  "tls-service-trust": {
    label: "A request passes the open port and the issuer check, then stops at the certificate name",
    before: "Open port, wrong name.",
    after: "Verified, HTTP 200.",
    nodes:
      node(40, 180, 145, 90, "Client", "curl") + node(233, 180, 145, 90, "Port", "open") +
      node(427, 180, 145, 90, "Issuer", "Portfolio Lab CA") + node(620, 180, 145, 90, "Name", "service.lab.test"),
    states: {
      "wrong-hostname": layer(
        wire("M185 225H233M378 225H427M572 225H581") + pulse("M175 225H596", "bad"),
        frame(620, 180, 145, 90, "o bad") + stop(596, 225) + text(692, 312, "No match", "bad")
      ),
      "untrusted-issuer": layer(
        wire("M185 225H233M378 225H388") + wire("M572 225H620", "quiet") + pulse("M175 225H402", "bad"),
        frame(427, 180, 145, 90, "o bad") + stop(402, 225) + text(499, 312, "Not trusted", "bad")
      ),
      verified: layer(
        good("M185 225H233M378 225H427M572 225H620") + pulse("M175 225H632", "good"),
        frame(427, 180, 145, 90, "o good") + frame(620, 180, 145, 90, "o good") + pass(596, 225) + text(692, 312, "HTTP 200", "good")
      )
    },
    card: { fault: ["wrong-hostname"], fixed: "verified" }
  },
  "smb-share-access": {
    label: "One user is stopped at the password and another at the share",
    before: "A bad password and a denial.",
    after: "Access added, file opens.",
    wires: frame(240, 84, 170, 282) + frame(460, 84, 140, 282),
    nodes:
      text(325, 225, "Password") + text(530, 225, "Share") + node(40, 84, 140, 76, "User 1", "labuser") +
      node(40, 290, 140, 76, "User 2", "auditor") + node(650, 290, 115, 76, "File", "readme.txt"),
    states: {
      "bad-password": layer(
        wire("M180 122H310") + pulse("M170 122H325", "bad"),
        stop(325, 122) + detail(325, 154, "LOGON_FAILURE", "bad")
      ),
      "access-denied": layer(
        wire("M180 328H515") + bad("M545 328H650") + pulse("M170 328H530", "bad"),
        stop(530, 328) + detail(530, 296, "ACCESS_DENIED", "bad")
      ),
      retest: layer(
        wire("M180 122H310") + good("M180 328H650") + pulse("M170 328H662", "good"),
        stop(325, 122, "quiet") + pass(530, 328)
      )
    },
    card: { fault: ["bad-password", "access-denied"], fixed: "retest" }
  },
  "reverse-proxy-path": {
    label: "A proxy sends traffic to port 9090, which refuses it, while the application listens on 8081",
    before: "Port 9090 refuses.",
    after: "Port 8081 returns 200.",
    nodes:
      node(40, 180, 145, 90, "Client") + node(275, 180, 170, 90, "Proxy", "Nginx") +
      node(570, 85, 185, 90, "8081", "inventory-api") + node(570, 275, 185, 90, "9090", "refused", "n ghost"),
    states: {
      direct: layer(
        wire("M112 180V142Q112 130 124 130H570") + pulse("M112 192V142Q112 130 124 130H582"),
        text(330, 98, "Direct", "quiet") + pass(538, 130, "quiet")
      ),
      "proxy-fault": layer(
        wire("M185 225H275") + bad(elbow(445, 225, 500, 320, 570)) + pulse(elbow(175, 225, 500, 320, 538), "bad"),
        stop(538, 320) + text(230, 196, "502", "bad")
      ),
      retest: layer(
        good("M185 225H275") + good(elbow(445, 225, 500, 130, 570)) + pulse(elbow(175, 225, 500, 130, 582), "good"),
        pass(538, 130) + text(230, 196, "200", "good")
      )
    },
    card: { fault: ["proxy-fault"], fixed: "retest" }
  },
  "ssh-access-permissions": {
    label: "A private key with file mode 0644 is ignored before it reaches the server",
    before: "Mode 0644, key ignored.",
    after: "Mode 0600, signed in.",
    nodes:
      node(50, 180, 170, 90, "Key file", " ") + node(315, 180, 170, 90, "Client", "OpenSSH") + node(580, 180, 170, 90, "Server", "TCP 22"),
    states: {
      "wrong-key": layer(
        wire("M220 225H315M485 225H517") + pulse("M210 225H532", "bad"),
        detail(135, 240, "a different key") + frame(580, 180, 170, 90, "o bad") + stop(532, 225) + text(665, 312, "Key refused", "bad")
      ),
      "unsafe-mode": layer(
        wire("M220 225H253") + bad("M485 225H580") + pulse("M210 225H268", "bad"),
        detail(135, 240, "lab_key") + frame(50, 180, 170, 90, "o bad") + stop(268, 225) + text(135, 312, "Mode 0644", "bad")
      ),
      retest: layer(
        good("M220 225H315M485 225H580") + pulse("M210 225H592", "good"),
        detail(135, 240, "lab_key") + pass(268, 225) + text(135, 312, "Mode 0600", "good")
      )
    },
    card: { fault: ["unsafe-mode"], fixed: "retest" }
  },
  "endpoint-deployment-rollback": {
    label: "Version 1.0.0 is replaced by 2.0.0, which fails",
    before: "2.0.0 fails its check.",
    after: "Rolled back, 2.0.1 passes.",
    nodes: node(50, 180, 170, 90, "1.0.0", " "),
    states: {
      baseline: layer(
        "",
        detail(135, 240, "active, healthy") + node(315, 70, 170, 90, "2.0.0", "not installed", "n ghost") +
          node(580, 180, 170, 90, "2.0.1", "not installed", "n ghost") + pass(220, 180, "quiet")
      ),
      "failed-release": layer(
        wire("M135 180V127Q135 115 147 115H304M293 106l12 9-12 9") + pulse("M135 192V127Q135 115 147 115H327", "bad"),
        detail(135, 240, "replaced") + node(315, 70, 170, 90, "2.0.0", "active, unhealthy", "n bad") + stop(485, 70) +
          text(400, 194, "Failed", "bad") + node(580, 180, 170, 90, "2.0.1", "not installed", "n ghost")
      ),
      rollback: layer(
        good("M400 160V213Q400 225 388 225H230") + wire("M241 216l-12 9 12 9", "good") + pulse("M400 150V213Q400 225 388 225H208", "good"),
        detail(135, 240, "active, healthy") + node(315, 70, 170, 90, "2.0.0", "inactive", "n ghost") +
          node(580, 180, 170, 90, "2.0.1", "not installed", "n ghost") + pass(220, 180)
      ),
      corrected: layer(
        good("M400 160V213Q400 225 388 225H230") + wire("M241 216l-12 9 12 9", "good") +
          good("M135 270V338Q135 350 147 350H653Q665 350 665 338V280") + wire("M656 291l9-12 9 12", "good") +
          pulse("M135 260V338Q135 350 147 350H653Q665 350 665 338V258", "good"),
        detail(135, 240, "inactive") + node(315, 70, 170, 90, "2.0.0", "inactive", "n ghost") + node(580, 180, 170, 90, "2.0.1", "active, healthy", "n good") +
          pass(750, 180) + text(400, 322, "Then 2.0.1", "good")
      )
    },
    card: { fault: ["failed-release"], fixed: "corrected" }
  },
  "macos-enrollment-filevault": {
    label: "Two separate checks for a Mac: enrollment and encryption",
    wires: wire("M240 127H305M495 127H560M240 323H305"),
    nodes:
      node(50, 82, 190, 90, "Owner", "who it belongs to") + node(305, 82, 190, 90, "Enrolled", "management profile") +
      node(560, 82, 190, 90, "Policy", "received or not") +
      node(50, 278, 190, 90, "FileVault", "on or off") + node(305, 278, 190, 90, "Key", "recovery key stored")
  },
  "laptop-boot-storage-triage": {
    label: "Four startup checks in order: power, disk, key and Windows",
    wires: wire("M185 225H233M378 225H427M572 225H620"),
    nodes:
      node(40, 180, 145, 90, "Power", "and POST") + node(233, 180, 145, 90, "Disk", "detected") +
      node(427, 180, 145, 90, "Key", "BitLocker") + node(620, 180, 145, 90, "Windows", "startup")
  },
  "enterprise-wifi-triage": {
    label: "Six Wi-Fi checks in order, from the adapter to DNS",
    wires: wire("M240 127H305M495 127H560M240 323H305M495 323H560M655 172V213Q655 225 643 225H157Q145 225 145 237V278"),
    nodes:
      node(50, 82, 190, 90, "Adapter", "detected") + node(305, 82, 190, 90, "Network", "joined") +
      node(560, 82, 190, 90, "802.1X", "signed in") +
      node(50, 278, 190, 90, "DHCP", "usable address") + node(305, 278, 190, 90, "Gateway", "route tested") +
      node(560, 278, 190, 90, "DNS", "and the service")
  }
};

/** Seconds a group of pulses takes, from the longest path in it. */
const runOf = (art: string) => {
  const longest = Math.max(0, ...[...art.matchAll(/--l:(\d+)/g)].map((match) => Number(match[1])));
  return Math.min(1.9, Math.max(0.55, longest / 620)).toFixed(2);
};

/** Puts the layers together. With `bench`, every state is included, in that order. */
export function draw(slug: string, bench?: string[]): string {
  const cover = covers[slug];
  if (!cover) throw new Error(`No cover for ${slug}`);
  const at = (id: string) => {
    const found = cover.states?.[id];
    if (!found) throw new Error(`No ${id} layer in the ${slug} drawing`);
    return found;
  };
  const group = (attribute: string, ids: string[], part: keyof Layer) => {
    const run = runOf(ids.map((id) => at(id).under + at(id).over).join(""));
    return `<g ${attribute} style="--run:${run}s">${ids.map((id) => at(id)[part]).join("")}</g>`;
  };
  const both = (part: keyof Layer) =>
    bench
      ? bench.map((id, index) => group(`data-s="${index + 1}"`, [id], part)).join("")
      : cover.card
        ? group('class="fault"', cover.card.fault, part) + group('class="fixed"', [cover.card.fixed], part)
        : "";
  return (cover.wires ?? "") + both("under") + cover.nodes + both("over");
}
