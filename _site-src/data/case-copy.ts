// Page wording for each published project. The evidence record itself (claims,
// artifacts, checksums, and limits) lives in projects.ts.

export type CaseCopy = {
  title: string;
  /** One or two sentences for cards. */
  summary: string;
  /** Opening paragraph on the case page. */
  lede: string;
  /** What the user sees and why the cause is not obvious. */
  problem: string;
  /** Plain-language steps. Guides use the approach text from projects.ts. */
  steps?: string[];
  area: "Endpoint support" | "Networking" | "Systems";
  tools: string;
  /** Short facts shown before the write-up. */
  facts: Array<{ label: string; value: string }>;
  /** Evidence shown first. The rest sits behind a disclosure. */
  lead: string[];
};

export const caseCopy: Record<string, CaseCopy> = {
  "windows-endpoint-readiness": {
    title: "“The network is down” was DNS",
    summary: "The service answered by IP address but not by name. One PowerShell check told the two apart.",
    lede: "A user reports that the network is down. On this Windows 11 machine the network was fine and only name lookup had failed. A PowerShell script checks each step in order and shows where the connection stops.",
    problem: "“The network is down” can mean many things. The laptop might have no usable address, no route to the service, or a working connection with broken name lookup. Each one needs a different fix, so the first job is to find out which it is.",
    steps: [
      "Collected the adapter, address, route, DNS server, gateway reply, name lookup, and a direct test of port 8443. Nothing on the laptop was changed.",
      "Set the wrong DNS server and ran the same checks. The service still answered by address, but its name returned nothing.",
      "Set the wrong static address and ran them again. This time the gateway, DNS, and the service all failed together.",
      "Corrected each fault, then started a new session and confirmed that everything passed."
    ],
    area: "Endpoint support",
    tools: "PowerShell, Windows 11",
    facts: [
      { label: "Fault", value: "Wrong DNS server, then a wrong static address" },
      { label: "Found by", value: "Testing the service by address and by name" },
      { label: "Fix", value: "Restored the DNS server" },
      { label: "Retest", value: "Both checks passed, then passed again in a new session" }
    ],
    lead: ["win-dns-fault", "win-dns-retest", "win-path-fault"]
  },
  "network-access-control": {
    title: "One access rule blocked user HTTPS",
    summary: "A deny rule placed too early cut users off from the server. Removing it restored access and kept guests out of the admin network.",
    lede: "One extra line in a Cisco access list stopped users from reaching the server. The rule counters showed which line was responsible. After the fix, the traffic that should stay blocked was tested too.",
    problem: "Access list rules are read from top to bottom, and the first match wins. A deny placed above the right permit blocks traffic that should be allowed. Fixing it carelessly can open something that should stay closed.",
    steps: [
      "Listed the traffic that must work, the traffic that must stay blocked, and the traffic that should not change.",
      "Checked the whole policy in Batfish and saved the result as the baseline.",
      "Added one HTTPS deny above the permit. The user’s request timed out and the deny counter went up.",
      "Removed that rule, repeated the checks, and tested that guests still could not reach the admin network."
    ],
    area: "Networking",
    tools: "Cisco ACLs, Packet Tracer, Batfish",
    facts: [
      { label: "Fault", value: "An HTTPS deny placed above the permit" },
      { label: "Found by", value: "12 matches on the deny rule" },
      { label: "Fix", value: "Removed sequence 5" },
      { label: "Retest", value: "Users reach the server, guests still cannot reach admin" }
    ],
    lead: ["acl-topology", "acl-failure", "acl-timeout-screen", "acl-correction", "acl-corrected-screen"]
  },
  "dhcp-failure-isolation": {
    title: "Three ways DHCP can fail",
    summary: "No offer, the wrong options, or two servers answering. The packets show which one it is.",
    lede: "A client without working network settings can have three quite different DHCP problems. Capturing the exchange shows whether no server replied, the lease carried wrong settings, or two servers replied.",
    problem: "From the user’s side, DHCP problems look alike. The laptop has no connection, or it has an address and still cannot reach anything. The packets show whether a server replied, which server it was and what settings it gave.",
    steps: [
      "Captured a normal exchange first: discover, offer, request, and acknowledge.",
      "Changed one thing on the server side at a time, then captured the exchange again.",
      "Compared the message type, server identifier, router, and DNS values in each capture.",
      "Restored the intended settings and captured one more clean exchange."
    ],
    area: "Networking",
    tools: "Kea DHCP, TShark",
    facts: [
      { label: "Faults", value: "No offer, wrong router and DNS, a second server" },
      { label: "Found by", value: "Reading the offer and its server identifier" },
      { label: "Fix", value: "Restored the intended server settings" },
      { label: "Retest", value: "One clean four-message exchange" }
    ],
    lead: ["dhcp-no-offer", "dhcp-wrong-options", "dhcp-faults"]
  },
  "packet-triage-library": {
    title: "Four captures, four faults",
    summary: "A failed name lookup, a refused connection, a duplicate address, and an MTU problem, each found in a few frames.",
    lede: "Four short cases, each with its own fault. For each one, a few fields in the capture explain what the user saw. A second capture shows the result after the change.",
    problem: "A packet capture can hold thousands of frames. The useful skill is knowing which few explain the problem, and proving with a second capture that the change worked.",
    steps: [
      "Wrote down where the capture was taken and what the user saw.",
      "Picked only the protocol fields needed to test the suspected fault.",
      "Recorded the change separately from the capture.",
      "Took a new capture afterwards to confirm the result."
    ],
    area: "Networking",
    tools: "TShark, tcpdump",
    facts: [
      { label: "Faults", value: "DNS, TCP reset, duplicate IP, path MTU" },
      { label: "Found by", value: "The few frames that explain each symptom" },
      { label: "Fix", value: "One recorded change per case" },
      { label: "Retest", value: "A separate capture for every case" }
    ],
    lead: []
  },
  "network-inventory-drift": {
    title: "What changed on the network",
    summary: "A scan compared with the expected device list finds what is missing, new, moved, or uncertain.",
    lede: "This lab compares a list of expected devices with what a scan actually finds. It separates real changes from a device it could not identify for certain.",
    problem: "Device lists go out of date. When a scan and the list disagree, some differences are real changes and others are only weak results. Treating a weak result as fact sends someone to fix a problem that does not exist.",
    steps: [
      "Wrote down the expected devices, their addresses, and the exact targets allowed in the scan.",
      "Ran a baseline scan that showed no differences.",
      "Took the printer away, moved the workstation, and added a device that was not on the list, then scanned again.",
      "Put everything back, compared again, rebuilt the network from scratch, and compared once more."
    ],
    area: "Networking",
    tools: "Nmap, Python, Docker",
    facts: [
      { label: "Changes", value: "One missing, one new, one moved, one uncertain" },
      { label: "Found by", value: "Comparing the scan with the device list" },
      { label: "Fix", value: "Returned the devices to their expected state" },
      { label: "Retest", value: "Zero differences, three times" }
    ],
    lead: ["inventory-baseline-map", "inventory-failure-map", "inventory-evaluation"]
  },
  "tls-service-trust": {
    title: "Port open, certificate refused",
    summary: "The port answers but HTTPS fails, once for the wrong hostname and once for an issuer the client does not trust.",
    lede: "An open port does not mean HTTPS will work. This lab produces the same curl error code twice for two different reasons, then corrects both and tests again.",
    problem: "The service port answers, but the client refuses the HTTPS connection. Either the certificate was issued for another name, or the client does not trust whoever issued it. Both give curl exit code 60.",
    steps: [
      "Created a private certificate authority and two certificates, one with the right hostname and one with the wrong one.",
      "Served the wrong one to a client that trusted the authority. The hostname check failed.",
      "Served the right one to a client that did not know the authority. The trust check failed.",
      "Used the right certificate with the trusted authority, inspected the handshake, and made a new request."
    ],
    area: "Systems",
    tools: "OpenSSL, curl",
    facts: [
      { label: "Faults", value: "Wrong hostname, then an untrusted issuer" },
      { label: "Found by", value: "Reading the message behind curl error 60" },
      { label: "Fix", value: "The right certificate with a trusted issuer" },
      { label: "Retest", value: "HTTP 200, certificate verified" }
    ],
    lead: ["tls-hostname-fault", "tls-trust-fault", "tls-certificate-check"]
  },
  "smb-share-access": {
    title: "Wrong password or no permission?",
    summary: "Two users cannot open the same file share. One has the wrong password and the other has no access.",
    lede: "Two people report that they cannot open a shared folder. The server is up for both. One is stopped at sign-in and the other at the share itself, so they need different fixes.",
    problem: "Both users say the same thing: the shared folder will not open. Resetting a password will not help someone who was never given access, and adding access will not help someone with the wrong password.",
    steps: [
      "Created two test users and one read-only share.",
      "Signed in as the allowed user with the wrong password. The server returned a logon failure.",
      "Signed in as the second user with the correct password. The server accepted the sign-in and then denied the share.",
      "Added only that user to the share and its group, then opened the file again.",
      "Checked that an unknown user was still refused."
    ],
    area: "Systems",
    tools: "Samba, SMB client",
    facts: [
      { label: "Faults", value: "A wrong password and a missing permission" },
      { label: "Found by", value: "Logon failure compared with access denied" },
      { label: "Fix", value: "Added one user to the share and its group" },
      { label: "Retest", value: "The file opens, an unknown user is still refused" }
    ],
    lead: ["smb-bad-password", "smb-access-denied", "smb-config"]
  },
  "reverse-proxy-path": {
    title: "A 502 with a healthy backend",
    summary: "The application was running. The proxy was sending requests to the wrong port.",
    lede: "Visitors see “502 Bad Gateway”, which looks like the application is down. Testing the application directly showed that it was healthy. The proxy log named the real problem, a wrong port number.",
    problem: "A 502 comes from the proxy, not the application. It means the proxy could not get a good answer from whatever sits behind it. Restarting both services may hide the cause without finding it.",
    steps: [
      "Called the application directly and confirmed that it was healthy.",
      "Pointed the proxy at a closed port and repeated the visitor’s request. It returned 502.",
      "Read the proxy configuration next to its error log, which showed a refused connection to port 9090.",
      "Changed the port to 8081, recreated the proxy, and made two successful requests."
    ],
    area: "Systems",
    tools: "Nginx, Python",
    facts: [
      { label: "Fault", value: "Proxy pointed at port 9090" },
      { label: "Found by", value: "A direct check, then the proxy log" },
      { label: "Fix", value: "Changed one port to 8081" },
      { label: "Retest", value: "HTTP 200, twice" }
    ],
    lead: ["proxy-direct", "proxy-fault", "proxy-log", "proxy-config"]
  },
  "ssh-access-permissions": {
    title: "The right key with the wrong file mode",
    summary: "SSH refused a different key, then ignored the correct one because other users could read the file.",
    lede: "The SSH port was open, but sign-in failed twice for different reasons. First the server refused the wrong key. Then the client itself ignored the right key because its file permissions were too open.",
    problem: "Port 22 answers, but the session never opens. The server may not accept the key, the client may be refusing to use it, or the account may not be allowed in. The error text tells them apart.",
    steps: [
      "Started an SSH server that allows one test account and one key.",
      "Confirmed that port 22 was reachable, then tried a different key. The server refused it.",
      "Tried the right key with file mode 0644. The client ignored it because other users could read the file.",
      "Set the key file to mode 0600, signed in, and read a test file.",
      "Repeated it from a new client and confirmed that an unknown account was still refused."
    ],
    area: "Systems",
    tools: "OpenSSH, Alpine Linux",
    facts: [
      { label: "Faults", value: "A different key, then mode 0644 on the right one" },
      { label: "Found by", value: "Separating server refusals from client warnings" },
      { label: "Fix", value: "Set the key file to mode 0600" },
      { label: "Retest", value: "Two new sessions, an unknown account still refused" }
    ],
    lead: ["ssh-wrong-key", "ssh-unsafe-mode", "ssh-mode-correction"]
  },
  "endpoint-deployment-rollback": {
    title: "A bad release, rolled back",
    summary: "Version 2.0.0 installed cleanly but failed its health check. The last working version came back, then a corrected one went out.",
    lede: "A software package can pass every file check and still not run. Here version 2.0.0 installs, fails its health check, and is replaced by the last working version. The user’s settings and data stay as they were.",
    problem: "A new version is installed and every package check passes, but the application does not work. The user needs a working version back quickly, with their settings and data untouched.",
    steps: [
      "Installed version 1.0.0 and recorded its health, the settings file, and the user data file.",
      "Installed 2.0.0. Its checksum and version were correct, but the health check failed because of a missing setting.",
      "Went back to 1.0.0 and confirmed that it was healthy.",
      "Installed the corrected 2.0.1, tested it in a new process, then ran the installer again to confirm it made no further change.",
      "Compared both data files at each stage. They had not changed."
    ],
    area: "Endpoint support",
    tools: "Shell scripting, macOS",
    facts: [
      { label: "Fault", value: "2.0.0 looks for a setting that does not exist" },
      { label: "Found by", value: "A health check after installing" },
      { label: "Fix", value: "Back to 1.0.0, then on to 2.0.1" },
      { label: "Retest", value: "Healthy, with both data files unchanged" }
    ],
    lead: ["deployment-failure", "deployment-rollback-retest", "deployment-data-boundary"]
  },
  "macos-enrollment-filevault": {
    title: "Mac enrollment and FileVault",
    summary: "Where to look when a Mac does not receive policy or its disk will not unlock.",
    lede: "Work out where a Mac stopped before changing anything: ownership, enrollment, policy, encryption, or the recovery key.",
    problem: "A Mac is not receiving policy, or the user cannot unlock the disk. Enrollment and encryption are separate systems, so check them separately.",
    area: "Endpoint support",
    tools: "macOS, Intune, FileVault",
    facts: [
      { label: "Use it when", value: "A Mac gets no policy or cannot be unlocked" },
      { label: "First check", value: "Who owns the Mac and how it was enrolled" },
      { label: "Stop before", value: "Removing management or changing encryption" },
      { label: "Based on", value: "Microsoft and Apple documentation" }
    ],
    lead: ["mac-flow", "mac-checks", "mac-boundary"]
  },
  "laptop-boot-storage-triage": {
    title: "A laptop that will not boot",
    summary: "How to tell a hardware fault from BitLocker recovery or a Windows startup problem.",
    lede: "Find the point where startup stops, then choose between hardware service, BitLocker recovery, and Windows repair without putting the data at risk.",
    problem: "The laptop will not start normally. The point where it stops tells you whether to look at the hardware, the drive, BitLocker, or Windows itself.",
    area: "Endpoint support",
    tools: "Dell diagnostics, BitLocker, Windows",
    facts: [
      { label: "Use it when", value: "A laptop stops before the Windows sign-in" },
      { label: "First check", value: "The exact stop point and message" },
      { label: "Stop before", value: "Resetting, reimaging, or replacing the drive" },
      { label: "Based on", value: "Dell and Microsoft documentation" }
    ],
    lead: ["hardware-tree", "hardware-ticket", "hardware-boundary"]
  },
  "enterprise-wifi-triage": {
    title: "Connected to Wi-Fi, no access",
    summary: "Six checks, from the adapter to the service, and what to record for the next team.",
    lede: "The network name is visible but nothing loads. These checks go from the adapter to the service in order, so the ticket reaches the right team with the right details.",
    problem: "The network is visible, but the user cannot reach internal services. Windows may have failed to join, failed to sign in, received no usable address, or failed at a later step.",
    area: "Networking",
    tools: "Windows 11, 802.1X",
    facts: [
      { label: "Use it when", value: "Wi-Fi is visible but work services are not" },
      { label: "First check", value: "Adapter, profile, and connection state" },
      { label: "Hand off with", value: "The failure reason from the Windows log" },
      { label: "Based on", value: "Microsoft documentation" }
    ],
    lead: ["wifi-layers", "wifi-worksheet", "wifi-handoff"]
  }
};

// The line in each output block that decides the case. Each entry must match a
// line of the excerpt exactly, so the output itself is never changed.
export const keyLines: Record<string, string[]> = {
  "win-dns-fault": ["[no answer]"],
  "win-dns-retest": ["A  192.0.2.10"],
  "win-path-fault": ["Gateway check  : Fail"],
  "acl-failure": ["    deny tcp 10.20.10.0 0.0.0.255 host 10.20.30.80 eq 443 (12 match(es))"],
  "acl-correction": ["    permit tcp 10.20.10.0 0.0.0.255 host 10.20.30.80 eq 443 (6 match(es))"],
  "dhcp-no-offer": ["Offer         : absent"],
  "dhcp-wrong-options": ["Observed router : 198.51.100.254", "Observed DNS    : 192.0.2.53"],
  "dhcp-faults": ["Offer servers : 198.51.100.2, 198.51.100.3"],
  "packet-dns": ["Failure     : rcode 3, NXDOMAIN"],
  "packet-tcp": ["Failure     : reset frame present"],
  "packet-arp": ["Failure owners     : 2"],
  "packet-mtu": ["Failure     : ICMP type 3, code 4, MTU 1200"],
  "inventory-evaluation": ["failure       : 4 findings"],
  "tls-certificate-check": ["Verify return code: 0 (ok)"],
  "smb-config": ["valid users = labuser auditor"],
  "proxy-log": ["upstream: http://[isolated-lab-address]:9090/health"],
  "proxy-config": ["after : proxy_pass http://backend:8081/health;"],
  "ssh-unsafe-mode": ["Permissions 0644 for 'lab_key' are too open."],
  "ssh-mode-correction": ["after=0600"],
  "deployment-failure": ["health_error=missing_api_url"],
  "deployment-rollback-retest": ["installed_version=1.0.0"],
  "deployment-data-boundary": ["configuration_result=unchanged", "user_state_result=unchanged"]
};

// Output blocks that show a working result. Their deciding line is marked in
// green. All others show a fault and are marked in coral.
export const fixedOutputs = new Set([
  "win-dns-retest",
  "acl-correction",
  "tls-certificate-check",
  "smb-config",
  "proxy-config",
  "ssh-mode-correction",
  "deployment-rollback-retest",
  "deployment-data-boundary"
]);

// The homepage shows the six Windows and networking labs. The rest are on the
// Work page.
export const featuredLab = "network-access-control";
export const sideLabs = ["windows-endpoint-readiness", "dhcp-failure-isolation"];
export const rowLabs = ["packet-triage-library", "smb-share-access", "network-inventory-drift"];

export function getCopy(slug: string): CaseCopy {
  const copy = caseCopy[slug];
  if (!copy) throw new Error(`No page copy for ${slug}`);
  return copy;
}
