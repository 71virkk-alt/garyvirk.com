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
  /** Plain-language steps. Playbooks use the approach text from projects.ts. */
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
    title: "Was it DNS or the PC’s IP address?",
    summary: "The service name failed both times. Testing port 8443 by IP address showed which fault it was.",
    lede: "In my Windows 11 lab, the service name failed to resolve in both tests. I checked port 8443 by IP address to see if I could still reach the service. That one check told the two faults apart.",
    problem: "A user would describe both faults the same way: the network is down. In the first, the PC has the wrong DNS server and only needs that setting back. In the second, the PC has an address on the wrong subnet, so the gateway does not reply either.",
    steps: [
      "I collected the adapter, address, route, DNS server, gateway reply, name lookup, and a direct test of port 8443. These checks change nothing on the PC.",
      "I set the wrong DNS server and ran the same checks. The gateway replied and port 8443 answered by IP address, but the name lookup returned nothing.",
      "I set an address on the wrong subnet and ran them again. The gateway, the name lookup, and port 8443 all failed.",
      "I put each setting back and tested again in a new session. The name resolved and the port answered both times."
    ],
    area: "Endpoint support",
    tools: "PowerShell, Windows 11",
    facts: [
      { label: "Faults", value: "Wrong DNS server, then a wrong static address" },
      { label: "Found by", value: "Testing port 8443 by IP address" },
      { label: "Fix", value: "Restored the DNS server, then the static address" },
      { label: "Retest", value: "Name and port both worked after each fix" }
    ],
    lead: ["win-dns-fault", "win-path-fault", "win-ticket"]
  },
  "network-access-control": {
    title: "One access rule blocked user HTTPS",
    summary: "An extra deny cut users off from the server. Its match counter named the line, and removing it brought access back.",
    lede: "One extra line in a Cisco access list stopped users from reaching the server. The match counter named the line. I removed it, then checked that guests were still blocked from the admin network.",
    problem: "An access list is read from top to bottom, and the first match wins. A deny above the right permit blocks traffic that should be allowed. Fixing it carelessly can open something that should stay closed.",
    steps: [
      "I listed the traffic that must work, the traffic that must stay blocked, and the traffic that should not change.",
      "I checked all 15 of those cases in a Batfish model and saved the result as the baseline.",
      "I added one HTTPS deny above the permit. The user’s request timed out, the deny counted 12 matches, and one of the 15 model checks failed.",
      "I removed that line. The page loaded, the permit counted 6 matches, and all 15 model checks passed.",
      "I reopened the untouched baseline in Packet Tracer. My first request timed out because the router was still starting. Once its four subinterfaces were up, the page loaded, and a guest ping to the admin network was blocked."
    ],
    area: "Networking",
    tools: "Cisco ACLs, Packet Tracer, Batfish",
    facts: [
      { label: "Fault", value: "An HTTPS deny placed above the permit" },
      { label: "Found by", value: "12 matches on the deny rule" },
      { label: "Fix", value: "Removed sequence 5" },
      { label: "Retest", value: "The page loads, and the model still blocks guests from admin" }
    ],
    lead: ["acl-topology", "acl-failure", "acl-timeout-screen", "acl-correction", "acl-corrected-screen"]
  },
  "dhcp-failure-isolation": {
    title: "Three ways DHCP can fail",
    summary: "No offer, the wrong options, or a second server answering. The packets show which one it is.",
    lede: "I set up three DHCP faults and captured each one. In the first, no server replied. In the second, the lease carried the wrong router and DNS server. In the third, two servers replied.",
    problem: "From the user’s side, DHCP problems look alike. The PC has no address, or it has one and still cannot reach anything. The packets show whether a server replied, which server it was, and what settings it gave.",
    steps: [
      "I captured a normal exchange first: discover, offer, request, and acknowledge.",
      "I changed one thing on the server side at a time and captured the exchange again.",
      "I compared the message type, server identifier, router, and DNS values in each capture.",
      "I restored the intended settings and captured one more clean exchange."
    ],
    area: "Networking",
    tools: "Kea DHCP, TShark",
    facts: [
      { label: "Faults", value: "No offer, wrong router and DNS, a second server" },
      { label: "Found by", value: "Reading the offer and its server identifier" },
      { label: "Fix", value: "Restored the intended server settings" },
      { label: "Retest", value: "One server, four messages, the right settings" }
    ],
    lead: ["dhcp-no-offer", "dhcp-wrong-options", "dhcp-faults"]
  },
  "packet-triage-library": {
    title: "Four captures, four faults",
    summary: "A failed name lookup, a refused connection, a duplicate address, and a packet too big for its path, each found in a few frames.",
    lede: "Four short cases, each with its own fault. A few fields in the capture show what went wrong, and a second capture confirms the change worked.",
    problem: "A packet capture can hold thousands of frames. The useful skill is knowing which few explain the problem, and proving with a second capture that the change worked.",
    steps: [
      "I wrote down where each capture was taken and what failed.",
      "I picked only the protocol fields needed to test the suspected fault.",
      "I recorded the change separately from the capture.",
      "I took a new capture afterwards to confirm the result."
    ],
    area: "Networking",
    tools: "TShark, tcpdump",
    facts: [
      { label: "Faults", value: "DNS, TCP reset, duplicate IP, path MTU" },
      { label: "Found by", value: "The few frames that show each fault" },
      { label: "Fix", value: "One recorded change per case" },
      { label: "Retest", value: "A separate capture for every case" }
    ],
    lead: []
  },
  "network-inventory-drift": {
    title: "What changed on the network",
    summary: "I compared a scan with the expected device list. One device had moved, one did not answer, and one was not on the list.",
    lede: "I compared a list of expected devices with what a scan found. The result separates real changes from a device I could not identify for certain.",
    problem: "Device lists go out of date. When a scan and the list disagree, some differences are real changes and others are only weak results. Treating a weak result as fact sends someone to fix a problem that does not exist.",
    steps: [
      "I wrote down the expected devices, their addresses, and the exact addresses the scan could check.",
      "I ran a baseline scan. It showed no differences.",
      "I took the printer away, moved the workstation, and added a device that was not on the list, then scanned again.",
      "I put everything back and compared again, then rebuilt the network from scratch and compared once more."
    ],
    area: "Networking",
    tools: "Nmap, Python, Docker",
    facts: [
      { label: "Changes", value: "One moved, one not answering, one unlisted and uncertain" },
      { label: "Found by", value: "Comparing the scan with the device list" },
      { label: "Fix", value: "Returned the devices to their expected state" },
      { label: "Retest", value: "Zero differences, three times" }
    ],
    lead: ["inventory-baseline-map", "inventory-failure-map", "inventory-evaluation"]
  },
  "tls-service-trust": {
    title: "Port open, certificate refused",
    summary: "The port answers but HTTPS fails, once for the wrong hostname and once for an issuer the client does not trust.",
    lede: "An open port does not mean HTTPS will work. I got the same curl error code twice for two different reasons, then corrected both and tested again.",
    problem: "The service port answers, but the client refuses the HTTPS connection. Either the certificate was issued for another name, or the client does not trust whoever issued it. Both give curl exit code 60.",
    steps: [
      "I created a private certificate authority and two certificates, one with the right hostname and one with the wrong one.",
      "I served the wrong one to a client that trusted the authority. The hostname check failed.",
      "I served the right one to a client that did not know the authority. The trust check failed.",
      "I used the right certificate with the trusted authority, inspected the handshake, and made a new request."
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
    lede: "In this lab, two users could not open the same shared folder. One was stopped at sign-in and the other at the share itself, so they needed different fixes.",
    problem: "Both users would say the same thing: the shared folder will not open. Resetting a password will not help someone who was never given access, and adding access will not help someone with the wrong password.",
    steps: [
      "I created two test users and one read-only share.",
      "I signed in as the allowed user with the wrong password. The server returned a logon failure.",
      "I signed in as the second user with the correct password. The server accepted the sign-in and then denied the share.",
      "I added only that user to the share and its group, then opened the file again.",
      "I checked that an unknown user was still refused."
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
    lede: "The proxy returned “502 Bad Gateway”, which looks like the application is down. I called the application directly and it was healthy. The proxy log named the real problem, a wrong port number.",
    problem: "Nginx sent this 502 itself, because it could not connect to the port in its settings. The request never reached the application. Restarting both services would not have fixed that.",
    steps: [
      "I called the application directly and confirmed that it was healthy.",
      "I pointed the proxy at a port where nothing was listening and repeated the request. It returned 502.",
      "I read the proxy configuration next to its error log, which showed a refused connection to port 9090.",
      "I changed the port to 8081, recreated the proxy, and made two successful requests."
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
    lede: "The SSH port was open, but my sign-in failed twice. First the server refused the wrong key. Then the client ignored the right key because other users could read the file.",
    problem: "Port 22 answers, but the session never opens. The server may not accept the key, the client may be refusing to use it, or the account may not be allowed in. The error text tells them apart.",
    steps: [
      "I started an SSH server that allows one test account and one key.",
      "I confirmed that port 22 was reachable, then tried a different key. The server refused it.",
      "I tried the right key with file mode 0644. The client ignored it because other users could read the file.",
      "I set the key file to mode 0600, signed in, and read a test file.",
      "I repeated it from a new client and confirmed that an unknown account was still refused."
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
    summary: "Version 2.0.0 of a test app installed cleanly but failed its health check. I went back to 1.0.0, then installed a corrected version.",
    lede: "On a Mac, I let version 2.0.0 of a small test app fail its health check, then went back to the last working version. The settings and data files stayed the same.",
    problem: "The new version is installed and its checksum is right, but the application does not work. The first job is to get a working version back without touching the user’s settings or data.",
    steps: [
      "I installed version 1.0.0 and recorded its health, the settings file, and the user data file.",
      "I installed 2.0.0. Its checksum and version were correct, but the health check failed because of a missing setting.",
      "I went back to 1.0.0 and confirmed that it was healthy. The failed 2.0.0 stays on the disk, inactive.",
      "I installed the corrected 2.0.1, tested it in a new shell, then ran the installer again to confirm it made no further change.",
      "I compared both data files at each stage. They had not changed."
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
    title: "Wi-Fi is visible, but nothing loads",
    summary: "Six checks, from the adapter to the service, and what to record for the next team.",
    lede: "Work from the adapter to the service in order, so the ticket reaches the right team with the right details.",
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
  "win-rollback": ["assessment_fault_domain=Healthy"],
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
  "win-rollback",
  "acl-correction",
  "tls-certificate-check",
  "smb-config",
  "proxy-config",
  "ssh-mode-correction",
  "deployment-rollback-retest",
  "deployment-data-boundary"
]);

// The homepage tells this lab in full, then shows six more as cards. The rest
// are on the Work page.
export const leadLab = "windows-endpoint-readiness";
export const homeLabs = [
  "network-access-control", "smb-share-access", "dhcp-failure-isolation",
  "packet-triage-library", "network-inventory-drift", "endpoint-deployment-rollback"
];

export function getCopy(slug: string): CaseCopy {
  const copy = caseCopy[slug];
  if (!copy) throw new Error(`No page copy for ${slug}`);
  return copy;
}
