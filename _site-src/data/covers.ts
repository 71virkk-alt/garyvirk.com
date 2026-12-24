// One drawing per project on an 800 x 500 field. Black ink on a flat colour.
// White always marks the fault, so the covers can be read as a set.

type Cover = { color: string; label: string; art: string };

const line = (d: string, dotted = false) =>
  `<path class="l${dotted ? " dot" : ""}" d="${d}"/>`;
const text = (x: number, y: number, value: string, anchor = "middle", extra = "") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}"${extra}>${value}</text>`;
const box = (x: number, y: number, w: number, h: number, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"${extra}/>`;
const dot = (x: number, y: number, r: number, extra = "") =>
  `<circle cx="${x}" cy="${y}" r="${r}"${extra}/>`;
const stop = (x: number, y: number) =>
  `${dot(x, y, 36, ' fill="#fff"')}${line(`M${x - 13} ${y - 13}l26 26M${x + 13} ${y - 13}l-26 26`)}`;
const dotted = ' class="l dot"';

const packetRows: Array<[string, number[], number]> = [
  ["DNS", [70, 150, 90, 150], 1],
  ["TCP", [120, 60, 180, 100], 3],
  ["ARP", [90, 90, 160, 120], 2],
  ["MTU", [180, 110, 60, 110], 0]
];

export const covers: Record<string, Cover> = {
  "windows-endpoint-readiness": {
    color: "#b7dcff",
    label: "A laptop reaches a service by address, but the same request by name stops",
    art:
      box(70, 130, 130, 210) + box(600, 130, 130, 210) +
      line("M200 185H600") + line("M200 285H364") + line("M436 285H600", true) + stop(400, 285) +
      text(400, 155, "By address") + text(400, 375, "By name") +
      text(135, 405, "Laptop") + text(665, 405, "Service")
  },
  "network-access-control": {
    color: "#ff6a3d",
    label: "User traffic stops at a deny rule in an access list before it reaches the server",
    art:
      dot(130, 175, 48) + dot(130, 345, 48) + box(622, 127, 96, 96) +
      line("M178 175H300") + line("M500 175H622", true) + line("M178 345H300") +
      box(300, 72, 200, 46) + box(300, 138, 200, 74, ' fill="#fff"') + box(300, 232, 200, 46) + box(300, 298, 200, 94) +
      text(400, 189, "Deny") + text(130, 272, "Users") + text(130, 442, "Guests") + text(670, 272, "Server")
  },
  "dhcp-failure-isolation": {
    color: "#ffd42e",
    label: "A client sends a DHCP discover and no offer comes back",
    art:
      line("M170 110V520M630 110V520") + line("M170 215H606M582 189l28 26-28 26") +
      line("M630 350H436", true) + stop(400, 350) +
      text(170, 82, "Client") + text(630, 82, "Server") + text(400, 188, "Discover") + text(400, 440, "No offer")
  },
  "packet-triage-library": {
    color: "#5b8cff",
    label: "Four packet captures, each with one frame marked",
    art: packetRows
      .map(([name, widths, marked], row) => {
        const y = 74 + row * 96;
        let x = 216;
        const frames = widths
          .map((width, index) => {
            const frame = `<rect x="${x}" y="${y}" width="${width}" height="58" rx="8"${index === marked ? ' fill="#fff"' : ""}/>`;
            x += width + 18;
            return frame;
          })
          .join("");
        return text(70, y + 43, name, "start") + frames;
      })
      .join("")
  },
  "network-inventory-drift": {
    color: "#c7ef5a",
    label: "Expected devices compared with the devices found on the network",
    art:
      text(80, 102, "Expected", "start") + [120, 260, 400, 540].map((x) => dot(x, 172, 38)).join("") +
      dot(680, 172, 38, dotted) +
      text(80, 302, "Found", "start") + dot(120, 372, 38) + dot(260, 372, 38, ' fill="#fff"') +
      dot(400, 372, 38, dotted) + dot(540, 372, 38) + dot(680, 372, 38, ' fill="#fff"')
  },
  "tls-service-trust": {
    color: "#e9e6dc",
    label: "A request passes the open port and stops at the certificate name check",
    art:
      dot(110, 230, 40) + line("M150 230H434") + line("M506 230H640", true) +
      line("M270 90V186M270 274V370") + line("M470 90V370") + stop(470, 230) + box(640, 170, 100, 120) +
      text(270, 432, "Port") + text(470, 432, "Name")
  },
  "smb-share-access": {
    color: "#ffb8cf",
    label: "One user is stopped at the password and another at the share",
    art:
      dot(105, 155, 38) + dot(105, 310, 38) + line("M143 155H264") + line("M336 155H640", true) +
      line("M143 310H494") + line("M566 310H640", true) +
      line("M300 80V270M300 350V380") + line("M530 80V115M530 195V380") + stop(300, 155) + stop(530, 310) +
      `<path d="M640 146a10 10 0 0 1 10-10h34l16 20h40a10 10 0 0 1 10 10v154a10 10 0 0 1-10 10H650a10 10 0 0 1-10-10z"/>` +
      text(300, 440, "Password") + text(530, 440, "Share")
  },
  "reverse-proxy-path": {
    color: "#9fe3b4",
    label: "A proxy sends traffic to closed port 9090 while the backend listens on 8081",
    art:
      box(80, 170, 180, 150) + text(170, 259, "Proxy", "middle", ' fill="#9fe3b4"') +
      box(560, 90, 170, 110) + text(645, 159, "8081", "middle", ' fill="#9fe3b4"') +
      box(560, 290, 170, 110, dotted) + text(645, 359, "9090") +
      line("M260 245H380V345H404") + line("M476 345H560", true) + stop(440, 345)
  },
  "ssh-access-permissions": {
    color: "#cdb9ff",
    label: "A private key with file mode 0644 stops before it reaches the server",
    art:
      dot(190, 210, 84) + dot(170, 210, 26, ' fill="#cdb9ff"') +
      `<path d="M260 188H560V292H520V232H478V270H438V232H260z"/>` +
      line("M676 210H1300", true) + stop(640, 210) + text(106, 402, "Mode 0644", "start")
  },
  "endpoint-deployment-rollback": {
    color: "#5fd3c8",
    label: "Version 1.0.0 moves to 2.0.0, returns after a failure, then moves to 2.0.1",
    art:
      box(70, 215, 180, 96) + box(310, 60, 180, 96) + box(550, 215, 180, 96) +
      line("M130 215V108H306") + line("M400 156V263H258M284 237l-28 26 28 26") +
      line("M160 311V410H640V319M614 345l26-28 26 28") + stop(490, 60) +
      ["1.0.0", "2.0.0", "2.0.1"]
        .map((version, index) =>
          text([160, 400, 640][index] ?? 0, [277, 122, 277][index] ?? 0, version, "middle", ' fill="#5fd3c8"')
        )
        .join("")
  },
  "macos-enrollment-filevault": {
    color: "#cfd2d6",
    label: "Two separate checks, managed and encrypted",
    art:
      text(80, 184, "Managed", "start") + `<rect x="560" y="124" width="160" height="86" rx="43"/>` +
      dot(677, 167, 31, ' fill="#cfd2d6"') + line("M80 250H720") +
      text(80, 350, "Encrypted", "start") + `<rect class="l" x="560" y="290" width="160" height="86" rx="43"/>` + dot(603, 333, 29)
  },
  "laptop-boot-storage-triage": {
    color: "#cfd2d6",
    label: "Four startup checks in order: power, disk, key and Windows",
    art:
      line("M110 225H650") + dot(110, 225, 46) + dot(290, 225, 46) +
      dot(470, 225, 44, ' class="l" style="fill:#cfd2d6"') + dot(650, 225, 44, ' class="l" style="fill:#cfd2d6"') +
      text(110, 335, "Power") + text(290, 335, "Disk") + text(470, 335, "Key") + text(660, 335, "Windows")
  },
  "enterprise-wifi-triage": {
    color: "#cfd2d6",
    label: "Wi-Fi signal arcs with the outer connection missing",
    art:
      dot(400, 380, 26) +
      line("M329 309A100 100 0 0 1 471 309") + line("M266 246A190 190 0 0 1 534 246") +
      line("M202 182A280 280 0 0 1 598 182", true)
  }
};
