// One drawing per project on an 800 x 500 field. Black ink on a flat colour.
// White always marks the fault, so the covers can be read as a set.
//
// Each lab drawing has two states. Shapes inside fault() show the lab while it
// was broken. Shapes inside fixed() show the result recorded after the change,
// and nothing beyond that record. The switch between them is plain CSS.

type Cover = {
  color: string;
  /** Description of the drawing as first shown. */
  label: string;
  /** One line under the drawing for each state. Labs only. */
  before?: string;
  after?: string;
  art: string;
};

const line = (d: string, dotted = false) =>
  `<path class="l${dotted ? " dot" : ""}" d="${d}"/>`;
const text = (x: number, y: number, value: string, anchor = "middle", extra = "") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}"${extra}>${value}</text>`;
const box = (x: number, y: number, w: number, h: number, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"${extra}/>`;
const dot = (x: number, y: number, r: number, extra = "") =>
  `<circle cx="${x}" cy="${y}" r="${r}"${extra}/>`;
const stop = (x: number, y: number) =>
  `<g class="stop">${dot(x, y, 36, ' fill="#fff"')}<path class="l x" d="M${x - 13} ${y - 13}l26 26M${x + 13} ${y - 13}l-26 26"/></g>`;
const dotted = ' class="l dot"';
const fault = (...shapes: string[]) => `<g class="fault">${shapes.join("")}</g>`;
const fixed = (...shapes: string[]) => `<g class="fixed">${shapes.join("")}</g>`;
const draw = (d: string) => `<path class="l draw" d="${d}"/>`;

const packetRows: Array<[string, number[], number]> = [
  ["DNS", [70, 150, 90, 150], 1],
  ["TCP", [120, 60, 180, 100], 3],
  ["ARP", [90, 90, 160, 120], 2],
  ["MTU", [180, 110, 60, 110], 0]
];

export const covers: Record<string, Cover> = {
  "not-found": {
    color: "#ff6a3d",
    label: "A request stops before it reaches the page",
    art:
      dot(140, 230, 52) + line("M192 230H364") + line("M436 230H590", true) + stop(400, 230) +
      box(590, 160, 120, 140, dotted) + text(140, 350, "You") + text(650, 350, "This page")
  },
  "windows-endpoint-readiness": {
    color: "#b7dcff",
    label: "A laptop reaches a service by address, but the same request by name stops",
    before: "The service answers by address. The same request by name returns nothing.",
    after: "With the right DNS server, both requests get through.",
    art:
      box(70, 130, 130, 210) + box(600, 130, 130, 210) +
      line("M200 185H600") + line("M200 285H364") +
      fault(line("M436 285H600", true), stop(400, 285)) + fixed(draw("M364 285H600")) +
      text(400, 155, "By address") + text(400, 375, "By name") +
      text(135, 405, "Laptop") + text(665, 405, "Service")
  },
  "network-access-control": {
    color: "#ff6a3d",
    // Rule order and wording follow USERS_IN and GUESTS_IN in cli-transcript.md.
    label: "User traffic stops at a deny rule in an access list before it reaches the server",
    before: "The deny is read first, so users never reach the server.",
    after: "The deny is gone. Users get through, and guests still cannot reach the admin network.",
    art:
      dot(120, 135, 44) + dot(120, 335, 44) + line("M164 135H280") + line("M164 335H280") + line("M520 335H640", true) +
      box(280, 93, 240, 84) + box(280, 189, 240, 58) + box(280, 293, 240, 84) + box(640, 91, 88, 88) + box(640, 291, 88, 88) +
      fault(
        line("M520 135H640", true), box(280, 93, 240, 84, ' fill="#fff"'), text(400, 148, "Deny 443"),
        text(400, 231, "Permit 443", "middle", ' fill="#ff6a3d"')
      ) +
      fixed(
        draw("M520 135H640"), text(400, 148, "Permit 443", "middle", ' fill="#ff6a3d"'),
        text(400, 231, "Permit DNS", "middle", ' fill="#ff6a3d"')
      ) +
      text(400, 348, "Deny admin", "middle", ' fill="#ff6a3d"') +
      text(120, 222, "Users") + text(120, 422, "Guests") + text(684, 222, "Server") + text(684, 422, "Admin")
  },
  "dhcp-failure-isolation": {
    color: "#ffd42e",
    label: "A client sends a DHCP discover and no offer comes back",
    before: "The client asks for an address and no offer comes back.",
    after: "The server answers and the client gets the right settings.",
    art:
      line("M170 110V520M630 110V520") + line("M170 215H606M582 189l28 26-28 26") +
      fault(line("M630 350H436", true), stop(400, 350), text(400, 440, "No offer")) +
      fixed(draw("M630 350H194"), line("M218 324l-28 26 28 26"), text(400, 440, "Offer")) +
      text(170, 82, "Client") + text(630, 82, "Server") + text(400, 188, "Discover")
  },
  "packet-triage-library": {
    color: "#5b8cff",
    label: "Four packet captures, each with one frame marked",
    before: "In each capture, one frame explains the fault.",
    after: "A second capture of each case shows the fault is gone.",
    art: packetRows
      .map(([name, widths, marked], row) => {
        const y = 74 + row * 96;
        let x = 216;
        const frames = widths
          .map((width, index) => {
            const frame = `<rect x="${x}" y="${y}" width="${width}" height="58" rx="8"${index === marked ? ' class="mark"' : ""}/>`;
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
    before: "One device is missing, one has moved, and one is new.",
    after: "The devices are back where the list says, with zero differences.",
    art:
      text(80, 102, "Expected", "start") + [120, 260, 400, 540].map((x) => dot(x, 172, 38)).join("") +
      dot(680, 172, 38, dotted) +
      text(80, 302, "Found", "start") + dot(120, 372, 38) + dot(260, 372, 38, ' class="mark"') + dot(540, 372, 38) +
      fault(dot(400, 372, 38, dotted), dot(680, 372, 38, ' fill="#fff"')) +
      fixed(dot(400, 372, 38), dot(680, 372, 38, dotted))
  },
  "tls-service-trust": {
    color: "#e9e6dc",
    label: "A request passes the open port and stops at the certificate name check",
    before: "The port answers, but the certificate was issued for another name.",
    after: "With the right certificate and a trusted issuer, the request gets HTTP 200.",
    art:
      dot(110, 230, 40) + line("M150 230H434") + line("M270 90V186M270 274V370") + line("M470 90V186M470 274V370") +
      fault(line("M506 230H640", true), line("M470 186V274"), stop(470, 230)) + fixed(draw("M434 230H640")) +
      box(640, 170, 100, 120) +
      text(270, 432, "Port") + text(470, 432, "Name")
  },
  "smb-share-access": {
    color: "#ffb8cf",
    label: "One user is stopped at the password and another at the share",
    before: "One user has the wrong password. The other was never given the share.",
    after: "The second user was added and the file opens. A wrong password is a separate fix.",
    art:
      dot(105, 155, 38) + dot(105, 310, 38) + line("M143 155H264") + line("M336 155H640", true) +
      line("M143 310H494") + line("M300 80V270M300 350V380") + line("M530 80V115M530 195V270M530 350V380") + stop(300, 155) +
      fault(line("M566 310H640", true), line("M530 270V350"), stop(530, 310)) + fixed(draw("M494 310H640")) +
      `<path d="M640 146a10 10 0 0 1 10-10h34l16 20h40a10 10 0 0 1 10 10v154a10 10 0 0 1-10 10H650a10 10 0 0 1-10-10z"/>` +
      text(300, 440, "Password") + text(530, 440, "Share")
  },
  "reverse-proxy-path": {
    color: "#9fe3b4",
    label: "A proxy sends traffic to closed port 9090 while the backend listens on 8081",
    before: "The proxy sends requests to 9090, where nothing is listening.",
    after: "The proxy sends requests to 8081 and gets HTTP 200.",
    art:
      box(80, 170, 180, 150) + text(170, 259, "Proxy", "middle", ' fill="#9fe3b4"') +
      box(560, 90, 170, 110) + text(645, 159, "8081", "middle", ' fill="#9fe3b4"') +
      box(560, 290, 170, 110, dotted) + text(645, 359, "9090") +
      line("M260 245H380") +
      fault(line("M380 245V345H404"), line("M476 345H560", true), stop(440, 345)) + fixed(draw("M380 245V145H560"))
  },
  "ssh-access-permissions": {
    color: "#cdb9ff",
    label: "A private key with file mode 0644 stops before it reaches the server",
    before: "Other users can read the key file, so SSH ignores it.",
    after: "At mode 0600 the same key signs in.",
    art:
      dot(190, 210, 84) + dot(170, 210, 26, ' fill="#cdb9ff"') +
      `<path d="M260 188H560V292H520V232H478V270H438V232H260z"/>` +
      fault(line("M676 210H1300", true), stop(640, 210), text(106, 402, "Mode 0644", "start")) +
      fixed(draw("M576 210H1300"), text(106, 402, "Mode 0600", "start"))
  },
  "endpoint-deployment-rollback": {
    color: "#5fd3c8",
    label: "Version 1.0.0 is replaced by 2.0.0, which fails",
    before: "2.0.0 installs, then fails its health check.",
    after: "1.0.0 comes back first. Then 2.0.1 goes out and passes.",
    art:
      box(70, 215, 180, 96) + line("M130 215V108H306") + text(160, 277, "1.0.0", "middle", ' fill="#5fd3c8"') +
      fault(
        box(310, 60, 180, 96), text(400, 122, "2.0.0", "middle", ' fill="#5fd3c8"'), stop(490, 60),
        box(550, 215, 180, 96, dotted), text(640, 277, "2.0.1")
      ) +
      fixed(
        box(310, 60, 180, 96, dotted), text(400, 122, "2.0.0"),
        box(550, 215, 180, 96), text(640, 277, "2.0.1", "middle", ' fill="#5fd3c8"'),
        draw("M400 156V263H258"), line("M284 237l-28 26 28 26"), draw("M160 311V410H640V319"), line("M614 345l26-28 26 28")
      )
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
