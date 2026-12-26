// One schematic per project on an 800 x 450 field. Cards show the whole field.
// Lab pages crop it to 16:7, so everything sits between y = 55 and y = 395.
//
// Each lab drawing has two states. Shapes inside fault() show the lab while it
// was broken, in coral. Shapes inside fixed() show the result recorded after
// the change, in green, and nothing beyond that record. Guides have one state
// and use neither colour. The switch between states is plain CSS.
//
// Addresses, ports, and names come from the published lab records. detail()
// text only appears when the drawing is wide enough to read it.

type Cover = {
  /** Description of the drawing as first shown. */
  label: string;
  /** One line under the drawing for each state. Labs only. */
  before?: string;
  after?: string;
  art: string;
};

type Tone = "" | "bad" | "good" | "quiet";

const text = (x: number, y: number, value: string, tone: Tone = "", anchor = "middle") =>
  `<text class="t ${tone}" x="${x}" y="${y}" dy=".35em" text-anchor="${anchor}">${value}</text>`;
const detail = (x: number, y: number, value: string, tone: Tone = "quiet", anchor = "middle") =>
  `<text class="d ${tone}" x="${x}" y="${y}" dy=".35em" text-anchor="${anchor}">${value}</text>`;
const wire = (d: string, tone: Tone = "", dashed = false) =>
  `<path class="w ${tone}${dashed ? " dash" : ""}" d="${d}"/>`;
const frame = (x: number, y: number, w: number, h: number, kind = "n") =>
  `<rect class="${kind}" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
/** A named box. The detail sits under the name when there is room for it. */
const node = (x: number, y: number, w: number, h: number, name: string, small = "", kind = "n") => {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const label = `<text class="t${small ? " up" : ""}" x="${cx}" y="${cy}" dy=".35em" text-anchor="middle">${name}</text>`;
  return frame(x, y, w, h, kind) + label + (small ? detail(cx, cy + 15, small) : "");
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
const pass = (x: number, y: number) => badge(x, y, "good", "m-6 0l4.5 4.5l8-9");
const fault = (...shapes: string[]) => `<g class="fault">${shapes.join("")}</g>`;
const fixed = (...shapes: string[]) => `<g class="fixed">${shapes.join("")}</g>`;
const bad = (d: string) => wire(d, "bad", true);
const good = (d: string) => `<path class="w good draw" d="${d}"/>`;

// Row name, frame widths, the frame that explains the fault, and what it said.
const packetRows: Array<[string, number[], number, string, string]> = [
  ["DNS", [60, 120, 70, 100], 1, "NXDOMAIN", "A record"],
  ["TCP", [100, 50, 130, 70], 3, "Reset", "No reset"],
  ["ARP", [80, 70, 120, 80], 2, "2 MACs", "1 MAC"],
  ["MTU", [130, 90, 50, 80], 0, "ICMP 3/4", "Delivered"]
];

// Expected address, device, found address. Same order as expected-inventory.json.
const inventoryColumns = [
  { expected: ".1", device: "edge-router", found: ".1" },
  { expected: ".20", device: "workstation", found: ".21" },
  { expected: ".30", device: "backup-nas", found: ".30" },
  { expected: ".50", device: "office-printer", found: "" }
];

export const covers: Record<string, Cover> = {
  "not-found": {
    label: "A request stops before it reaches the page",
    art:
      node(60, 180, 190, 90, "You") + wire("M250 225H385") + bad("M415 225H550") + stop(400, 225) +
      node(550, 180, 190, 90, "This page", "", "n ghost")
  },
  "windows-endpoint-readiness": {
    label: "A laptop reaches a service by address, but looking up its name gets no answer",
    before: "The service answers by address. The same request by name returns nothing.",
    after: "With the right DNS server, both requests get through.",
    art:
      wire(elbow(230, 225, 300, 130, 550)) + wire(elbow(230, 225, 300, 320, 410)) +
      text(425, 98, "TCP 8443", "quiet") +
      fault(bad("M440 320H550"), stop(425, 320), text(425, 368, "No answer", "bad")) +
      fixed(good(elbow(230, 225, 300, 320, 550)), pass(425, 320), text(425, 368, "A 192.0.2.10", "good")) +
      node(50, 180, 180, 90, "Laptop", "Windows 11") + node(550, 85, 200, 90, "Service", "192.0.2.10") +
      node(550, 275, 200, 90, "DNS", "service.example.test")
  },
  "network-access-control": {
    // Rule order and wording follow USERS_IN and GUESTS_IN in cli-transcript.md.
    label: "User traffic stops at a deny rule in an access list before it reaches the server",
    before: "The deny is read first, so users never reach the server.",
    after: "The deny is gone. Users get through, and guests still cannot reach the admin network.",
    art:
      `<g transform="translate(0 8)">` +
      wire("M200 122H280M200 328H280") + wire("M520 328H600", "", true) +
      frame(280, 84, 240, 152) + detail(280, 68, "USERS_IN", "quiet", "start") +
      detail(280, 274, "GUESTS_IN", "quiet", "start") +
      fault(
        frame(280, 84, 240, 76, "o bad"), text(400, 122, "Deny 443", "bad"), text(400, 198, "Permit 443", "quiet"),
        bad("M520 122H600"), stop(560, 122)
      ) +
      fixed(
        frame(280, 84, 240, 76, "o good"), text(400, 122, "Permit 443", "good"), text(400, 198, "Permit DNS", "quiet"),
        good("M520 122H600"), pass(560, 122)
      ) +
      node(50, 84, 150, 76, "Users", "10.20.10.0/24") + node(600, 84, 150, 76, "Server", "10.20.30.80:443") +
      node(50, 290, 150, 76, "Guests", "10.20.40.0/24") + node(280, 290, 240, 76, "Deny admin") +
      node(600, 290, 150, 76, "Admin", "10.20.20.0/24") +
      `</g>`
  },
  "dhcp-failure-isolation": {
    label: "A client sends a DHCP discover and no offer comes back",
    before: "The client asks for an address and no offer comes back.",
    after: "The server answers and the client gets the right settings.",
    art:
      wire("M170 122V450M630 122V450", "quiet") + wire("M170 190H622M611 181l12 9-12 9") + text(400, 167, "Discover") +
      fault(bad("M630 270H416"), stop(400, 270), text(400, 322, "No offer", "bad")) +
      fixed(
        good("M630 256H178M189 247l-12 9 12 9"), text(400, 233, "Offer", "good"),
        good("M170 322H622M611 313l12 9-12 9"), text(400, 299, "Request", "good"),
        good("M630 388H178M189 379l-12 9 12 9"), text(400, 365, "Ack", "good")
      ) +
      node(80, 58, 180, 64, "Client") + node(540, 58, 180, 64, "Server", "198.51.100.2")
  },
  "packet-triage-library": {
    label: "Four packet captures, each with one frame marked",
    before: "In each capture, one frame explains the fault.",
    after: "A second capture of each case shows the fault is gone.",
    art: packetRows
      .map(([name, widths, marked, before, after], row) => {
        const y = 70 + row * 86;
        let x = 165;
        const frames = widths
          .map((width, index) => {
            const at = x;
            x += width + 12;
            return (
              frame(at, y, width, 52) +
              (index === marked ? fault(frame(at, y, width, 52, "o solid bad")) + fixed(frame(at, y, width, 52, "o good")) : "")
            );
          })
          .join("");
        return (
          text(55, y + 26, name, "", "start") + frames +
          fault(text(745, y + 26, before, "bad", "end")) + fixed(text(745, y + 26, after, "good", "end"))
        );
      })
      .join("")
  },
  "network-inventory-drift": {
    label: "Expected devices compared with the devices found on the network",
    before: "The workstation moved, the printer is missing, and an unknown device answered.",
    after: "All four devices are back where the list says, with zero differences.",
    art:
      text(55, 84, "Expected", "quiet", "start") + text(55, 256, "Found", "quiet", "start") +
      inventoryColumns
        .map(({ expected, device, found }, index) => {
          const x = 55 + index * 140;
          const same = expected === found;
          return (
            node(x, 112, 130, 76, expected, device) +
            (same
              ? node(x, 284, 130, 76, found, device)
              : fault(node(x, 284, 130, 76, found || "Gone", device, found ? "n bad" : "n bad ghost")) +
                fixed(node(x, 284, 130, 76, expected, device, "n good")))
          );
        })
        .join("") +
      fault(node(615, 284, 130, 76, ".60", "not listed", "n bad"), text(745, 256, "4 findings", "bad", "end")) +
      fixed(text(745, 256, "0 findings", "good", "end"))
  },
  "tls-service-trust": {
    label: "A request passes the open port and stops at the certificate name check",
    before: "The port answers, but the certificate was issued for another name.",
    after: "With the right certificate and a trusted issuer, the request gets HTTP 200.",
    art:
      wire("M185 225H233M378 225H427") +
      node(40, 180, 145, 90, "Client", "curl") + node(233, 180, 145, 90, "Port", "open") +
      node(427, 180, 145, 90, "Name", "service.lab.test") + node(620, 180, 145, 90, "Issuer", "Portfolio Lab CA") +
      fault(frame(427, 180, 145, 90, "o bad"), bad("M572 225H620"), stop(596, 225), text(499, 312, "No match", "bad")) +
      fixed(
        good("M185 225H233M378 225H427M572 225H620"), frame(427, 180, 145, 90, "o good"), frame(620, 180, 145, 90, "o good"),
        pass(596, 225), text(692, 312, "HTTP 200", "good")
      )
  },
  "smb-share-access": {
    label: "One user is stopped at the password and another at the share",
    before: "One user has the wrong password. The other was never given the share.",
    after: "The second user was added and the file opens. A wrong password is a separate fix.",
    art:
      frame(240, 84, 170, 282) + frame(460, 84, 140, 282) + text(325, 225, "Password") + text(530, 225, "Share") +
      wire("M180 122H310M180 328H515") +
      fault(
        stop(325, 122), detail(325, 154, "LOGON_FAILURE", "bad"),
        bad("M545 328H650"), stop(530, 328), detail(530, 296, "ACCESS_DENIED", "bad")
      ) +
      fixed(stop(325, 122, "quiet"), good("M180 328H650"), pass(530, 328)) +
      node(40, 84, 140, 76, "User 1", "labuser") + node(40, 290, 140, 76, "User 2", "auditor") +
      node(650, 290, 115, 76, "File", "readme.txt")
  },
  "reverse-proxy-path": {
    label: "A proxy sends traffic to closed port 9090 while the backend listens on 8081",
    before: "The proxy sends requests to 9090, where nothing is listening.",
    after: "The proxy sends requests to 8081 and gets HTTP 200.",
    art:
      wire("M185 225H275") +
      fault(bad(elbow(445, 225, 500, 320, 570)), stop(538, 320), text(230, 196, "502", "bad")) +
      fixed(good("M185 225H275"), good(elbow(445, 225, 500, 130, 570)), pass(538, 130), text(230, 196, "200", "good")) +
      node(40, 180, 145, 90, "Client") + node(275, 180, 170, 90, "Proxy", "Nginx") +
      node(570, 85, 185, 90, "8081", "inventory-api") + node(570, 275, 185, 90, "9090", "closed", "n ghost")
  },
  "ssh-access-permissions": {
    label: "A private key with file mode 0644 is ignored before it reaches the server",
    before: "Other users can read the key file, so SSH ignores it.",
    after: "At mode 0600 the same key signs in.",
    art:
      fault(bad("M220 225H315M485 225H580"), stop(268, 225), text(135, 312, "Mode 0644", "bad")) +
      fixed(good("M220 225H315M485 225H580"), pass(268, 225), text(135, 312, "Mode 0600", "good")) +
      node(50, 180, 170, 90, "Key file", "lab_key") + node(315, 180, 170, 90, "Client", "OpenSSH") +
      node(580, 180, 170, 90, "Server", "TCP 22")
  },
  "endpoint-deployment-rollback": {
    label: "Version 1.0.0 is replaced by 2.0.0, which fails",
    before: "2.0.0 installs, then fails its health check.",
    after: "1.0.0 comes back first. Then 2.0.1 goes out and passes.",
    art:
      node(50, 180, 170, 90, "1.0.0", "healthy") +
      fault(
        wire("M135 180V127Q135 115 147 115H304M293 106l12 9-12 9"), node(315, 70, 170, 90, "2.0.0", "health check", "n bad"),
        stop(485, 70), text(400, 194, "Failed", "bad"), node(580, 180, 170, 90, "2.0.1", "not released", "n ghost")
      ) +
      fixed(
        node(315, 70, 170, 90, "2.0.0", "removed", "n ghost"), good("M400 160V213Q400 225 388 225H230M241 216l-12 9 12 9"),
        good("M135 270V338Q135 350 147 350H653Q665 350 665 338V280M656 291l9-12 9 12"),
        node(580, 180, 170, 90, "2.0.1", "healthy", "n good"), pass(750, 180), text(400, 322, "Then 2.0.1", "good")
      )
  },
  "macos-enrollment-filevault": {
    label: "Two separate checks for a Mac: enrollment and encryption",
    art:
      wire("M240 127H305M495 127H560M240 323H305") +
      node(50, 82, 190, 90, "Owner", "who it belongs to") + node(305, 82, 190, 90, "Enrolled", "management profile") +
      node(560, 82, 190, 90, "Policy", "received or not") +
      node(50, 278, 190, 90, "FileVault", "on or off") + node(305, 278, 190, 90, "Key", "recovery key stored")
  },
  "laptop-boot-storage-triage": {
    label: "Four startup checks in order: power, disk, key and Windows",
    art:
      wire("M185 225H233M378 225H427M572 225H620") +
      node(40, 180, 145, 90, "Power", "and POST") + node(233, 180, 145, 90, "Disk", "detected") +
      node(427, 180, 145, 90, "Key", "BitLocker") + node(620, 180, 145, 90, "Windows", "startup")
  },
  "enterprise-wifi-triage": {
    label: "Six Wi-Fi checks in order, from the adapter to DNS",
    art:
      wire("M240 127H305M495 127H560M240 323H305M495 323H560M655 172V213Q655 225 643 225H157Q145 225 145 237V278") +
      node(50, 82, 190, 90, "Adapter", "detected") + node(305, 82, 190, 90, "Network", "joined") +
      node(560, 82, 190, 90, "802.1X", "signed in") +
      node(50, 278, 190, 90, "DHCP", "usable address") + node(305, 278, 190, 90, "Gateway", "route tested") +
      node(560, 278, 190, 90, "DNS", "and the service")
  }
};
