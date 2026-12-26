export type ProjectTier = "flagship" | "supporting" | "technical-note" | "archived";
export type ProjectKind = "executed-lab" | "technical-note" | "archive";
export type ProjectReleaseState = "published" | "withheld";
export type EvidenceLevel = "E0" | "source-cited" | "E2" | "E3" | "E4";
export type PrivacyClass = "public-sanitized" | "private-supporting";
export type PresentationType =
  | "timeline"
  | "change"
  | "packet"
  | "notes"
  | "intune"
  | "directory"
  | "macos"
  | "hardware"
  | "wifi"
  | "inventory"
  | "tls"
  | "smb"
  | "service"
  | "deployment"
  | "archive";
export type ArtifactRole =
  | "execution-proof"
  | "deterministic-illustration"
  | "derived-visual"
  | "generated-illustration";
export type ArtifactOrigin = "captured" | "derived" | "cited" | "generated";
export type ProofValue = "execution" | "explanation";
export type VisualizationNodeState = "normal" | "failed" | "changed" | "unknown";

export type ProjectStatus = {
  completion:
    | "Complete within stated scope"
    | "Research note"
    | "Blocked by execution gate"
    | "Archived";
  execution: string;
  review: string;
  publication:
    | "Selected evidence on this page"
    | "Cited sources and labelled aids"
    | "Withheld"
    | "Private";
  evidenceLevel: EvidenceLevel;
};

export type EvidenceArtifact = {
  id: string;
  title: string;
  kind: "command" | "result" | "diagram" | "record";
  caption: string;
  claimIds: string[];
  privacyClass: PrivacyClass;
  role?: ArtifactRole;
  items?: Array<{
    label: string;
    value: string;
  }>;
  excerpt?: string;
  src?: string;
  alt?: string;
  width?: number;
  height?: number;
  origin?: ArtifactOrigin;
  proofValue?: ProofValue;
  download?: string;
  sha256?: string;
};

export type ProjectClaim = {
  id: string;
  publicWording: string;
  evidenceRefs: string[];
  sourceRefs?: string[];
  limitation: string;
  verification: "verified" | "lab-demonstrated" | "source-cited" | "withheld";
};

export type SourceReference = {
  id: string;
  title: string;
  publisher: string;
  url: string;
  supports: string;
};

export type ProjectMatrixRow = {
  check: string;
  failure: string;
  corrected: string;
};

export type ProjectNote = {
  title: string;
  symptom: string;
  evidence: string;
  result: string;
  limitation: string;
};

export type ProjectVisualization = {
  title: string;
  description: string;
  depth?: "flat" | "layered";
  nodes: Array<{
    id: string;
    label: string;
    detail: string;
  }>;
  states: Array<{
    id: string;
    /** Decides the colour: neutral before, coral for a fault, green for the recorded fix. */
    phase: "before" | "fault" | "fixed";
    label: string;
    summary: string;
    artifactIds: string[];
    /** What the record shows at each checkpoint, or why it shows nothing.
        scripts/lab-results.mjs reads the same answers from the published files. */
    checks: Record<string, [VisualizationNodeState, string]>;
  }>;
};

export type PortfolioProject = {
  number: string;
  slug: string;
  title: string;
  tier: ProjectTier;
  kind: ProjectKind;
  releaseState: ProjectReleaseState;
  presentation: PresentationType;
  discipline: string;
  summary: string;
  employerValue: string;
  ownership: string;
  environment: string[];
  status: ProjectStatus;
  question: string;
  approach: string[];
  outcome: string;
  limitation: string;
  claims: ProjectClaim[];
  evidence: EvidenceArtifact[];
  sources?: SourceReference[];
  processLabel?: string;
  processHeading?: string;
  evidenceHeading?: string;
  evidenceDescription?: string;
  matrixHeadings?: {
    check: string;
    failure: string;
    corrected: string;
  };
  matrix?: ProjectMatrixRow[];
  notes?: ProjectNote[];
  visualization?: ProjectVisualization;
};

export const projects: PortfolioProject[] = [
  {
    number: "01",
    slug: "windows-endpoint-readiness",
    title: "Windows endpoint connectivity triage",
    tier: "flagship",
    kind: "executed-lab",
    releaseState: "published",
    presentation: "timeline",
    discipline: "IT support · PowerShell · Windows 11",
    summary:
      "A PowerShell diagnostic that distinguishes a DNS failure from a wider connectivity problem, then records the result for handoff.",
    employerValue:
      "Direct TCP still works while name resolution fails, narrowing the fault to DNS.",
    ownership:
      "The collector, fault classifications, controlled Windows scenarios, reviewed outputs, and public excerpts shown here.",
    environment: ["Windows 11 ARM64", "PowerShell 7", "Pester", "UTM"],
    status: {
      completion: "Complete within stated scope",
      execution: "Controlled Windows 11 ARM64 run",
      review: "Checklist-based technical review",
      publication: "Selected evidence on this page",
      evidenceLevel: "E4"
    },
    question:
      "A user says the network is down. Is the endpoint missing a usable path, or can it still reach the service directly while DNS fails?",
    approach: [
      "Capture the adapter, address, route, DNS server, gateway response, name resolution, and direct TCP result without changing the endpoint.",
      "Introduce one controlled fault outside the collector and repeat the same checks.",
      "Correct only the known fault, then run the full collection again.",
      "Start a fresh disposable session and confirm that the fault is absent before the final healthy check."
    ],
    outcome:
      "The DNS-only scenario kept direct TCP available while name resolution failed. The wrong-static-network scenario changed the address and route together and removed the usable path. Each correction produced a separate healthy retest.",
    limitation:
      "One Windows 11 lab machine. Production networks, automatic repair, and a network adapter that is actually down are out of scope.",
    claims: [
      {
        id: "win-dns-01",
        publicWording:
          "With the wrong DNS server, the service still answered on TCP 8443 by address, but its name returned nothing.",
        evidenceRefs: ["win-dns-fault", "win-dns-retest"],
        limitation: "The test covers one controlled DNS-server fault.",
        verification: "verified"
      },
      {
        id: "win-path-01",
        publicWording:
          "With the adapter on the wrong subnet, the gateway, DNS, and direct TCP checks all failed together.",
        evidenceRefs: ["win-path-fault", "win-rollback"],
        limitation: "The test covers one controlled static-address fault.",
        verification: "verified"
      }
    ],
    evidence: [
      {
        id: "win-dns-fault",
        title: "DNS fault",
        kind: "command",
        caption:
          "The port answered by IP address and the name returned nothing. The path to the service worked, so DNS was the problem.",
        claimIds: ["win-dns-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/windows-native-v6/payload/scenarios/dns-only/failure/transcript.txt",
        sha256: "3e77c5a0da7fa34bedf7590c0547983dd414abd0e66a2c55091eefaec1f6c295",
        excerpt:
          "Test-NetConnection 192.0.2.10 -Port 8443\nTcpTestSucceeded : True\n\nResolve-DnsName service.example.test\n[no answer]\n\nAssessment : Fail / DNSOnly"
      },
      {
        id: "win-dns-retest",
        title: "After restoring DNS",
        kind: "result",
        caption:
          "With the right DNS server back, the name resolves and the full check comes back Healthy.",
        claimIds: ["win-dns-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/windows-native-v6/payload/scenarios/dns-only/post-correction/transcript.txt",
        sha256: "3e55f9c8babe37abd86641cff55139f1b111f0c00bdac26c350869cacb7959ed",
        excerpt:
          "Resolve-DnsName service.example.test\nA  192.0.2.10\n\nTest-NetConnection 192.0.2.10 -Port 8443\nTcpTestSucceeded : True\n\nAssessment : Pass / Healthy"
      },
      {
        id: "win-path-fault",
        title: "Wrong static address",
        kind: "command",
        caption:
          "The PC was given an address on a different subnet. The gateway, the name lookup, and port 8443 all failed.",
        claimIds: ["win-path-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/windows-native-v6/payload/scenarios/wrong-static-network/failure/transcript.txt",
        sha256: "c8212c6e7ef435c7a6b5064be8b82cf3134f453482927725b826a64268ec87c4",
        excerpt:
          "IPv4Address   : 198.51.100.20\nDefaultGateway : 198.51.100.1\nGateway check  : Fail\nTCP 8443       : False\nAssessment     : Fail / NetworkPath"
      },
      {
        id: "win-rollback",
        title: "Retest in a new session",
        kind: "record",
        caption:
          "The wrong address was put back and tested in a new session. The first gateway check could not run, so the script collected it again. Everything passed.",
        claimIds: ["win-path-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/windows-native-v6/payload/scenarios/wrong-static-network/rollback/transcript.txt",
        sha256: "6cbd941513c57507e1ec661e36be1a98ee0c7688f3b0946d9aa884ea4c762f51",
        excerpt:
          "service.example.test A    0   Answer  192.0.2.10\nTcpTestSucceeded         : True\nassessment_status=Pass\nassessment_fault_domain=Healthy"
      },
      {
        id: "win-ticket",
        title: "Example ticket",
        kind: "record",
        caption:
          "The DNS fault, written up the way I would leave it in a ticket.",
        claimIds: ["win-dns-01", "win-path-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "explanation",
        download: "/work-assets/evidence/windows-native-v6/payload/summary.json",
        sha256: "0ccf1b075c3c238696df20d51a19d54063de2e716f87b202499d8212b5f1945d",
        excerpt:
          "Symptom : The service does not open by name.\nChecks  : The gateway replied. TCP 8443 answered by IP address. The name lookup returned nothing.\nFix     : Restored the DNS server setting.\nRetest  : The name resolved and port 8443 still answered.\nScope   : Home lab, not a customer ticket."
      }
    ],
    matrix: [
      { check: "Adapter and IP", failure: "Available", corrected: "Available" },
      { check: "Direct service TCP", failure: "Available", corrected: "Available" },
      { check: "DNS name", failure: "No answer", corrected: "A record returned" },
      { check: "Assessment", failure: "DNSOnly", corrected: "Healthy" }
    ],
    visualization: {
      title: "Compare a DNS failure with a broken network path.",
      description:
        "Switch between the two inserted faults and the retest. The highlighted checkpoint shows why the next action changes.",
      depth: "layered",
      nodes: [
        { id: "adapter", label: "Adapter", detail: "Link and address" },
        { id: "gateway", label: "Gateway", detail: "Ping to 192.0.2.1" },
        { id: "dns", label: "DNS", detail: "Look up the service name" },
        { id: "tcp", label: "TCP 8443", detail: "Service tested by IP address" }
      ],
      states: [
        {
          id: "dns-fault",
          phase: "fault",
          label: "DNS fault",
          summary: "The gateway replies and the service answers by IP address. Only the name lookup gets nothing back.",
          artifactIds: ["win-dns-fault"],
          checks: { adapter: ["normal", "Up"], gateway: ["normal", "Replied"], dns: ["failed", "No answer"], tcp: ["normal", "Answered"] }
        },
        {
          id: "wrong-network",
          phase: "fault",
          label: "Wrong network",
          summary: "The PC has an address on another subnet. The gateway, the name lookup, and the service by IP address all fail.",
          artifactIds: ["win-path-fault"],
          checks: { adapter: ["changed", "Wrong subnet"], gateway: ["failed", "No reply"], dns: ["failed", "No answer"], tcp: ["failed", "Failed"] }
        },
        {
          id: "retest",
          phase: "fixed",
          label: "After the fix",
          summary: "I restored each setting and tested again. Both times the name resolved and the port answered.",
          artifactIds: ["win-dns-retest", "win-rollback"],
          checks: { adapter: ["normal", "Up"], gateway: ["normal", "Replied"], dns: ["normal", "Resolved"], tcp: ["normal", "Answered"] }
        }
      ]
    }
  },
  {
    number: "02",
    slug: "network-access-control",
    title: "Validating a network access rule change",
    tier: "flagship",
    kind: "executed-lab",
    releaseState: "published",
    presentation: "change",
    discipline: "Networking · Cisco ACLs · Batfish",
    summary:
      "This lab tests one ACL change against required and blocked traffic, corrects a deliberate regression, and repeats the baseline checks.",
    employerValue:
      "Removing the inserted deny restores user HTTPS while guest-to-admin traffic remains blocked.",
    ownership:
      "The policy intent, four-zone configurations, Batfish model, representative Packet Tracer checks, and failure, correction, and rollback comparisons.",
    environment: ["Cisco Packet Tracer 9", "802.1Q", "Cisco ACLs", "Batfish"],
    status: {
      completion: "Complete within stated scope",
      execution: "Batfish model and Packet Tracer checks",
      review: "Automated consistency checks",
      publication: "Selected evidence on this page",
      evidenceLevel: "E3"
    },
    question:
      "Will an ACL change restore the required HTTPS path without opening guest-to-admin access or changing unrelated policy?",
    approach: [
      "Write the required, prohibited, and unaffected flows before editing the ACL.",
      "Model the complete policy in Batfish and record the baseline result.",
      "Insert one earlier HTTPS deny and observe the declared regression.",
      "Remove the inserted rule, repeat the checks, and reopen the untouched rollback state."
    ],
    outcome:
      "The inserted deny blocked user HTTPS. Removing it restored the intended path while guest-to-admin traffic remained blocked.",
    limitation:
      "Batfish checked the full set of rules. Packet Tracer tested a sample of the same traffic on a router-on-a-stick version of the network.",
    claims: [
      {
        id: "acl-change-01",
        publicWording:
          "An extra deny rule blocked user HTTPS to the server. Removing it brought access back.",
        evidenceRefs: ["acl-topology", "acl-failure", "acl-correction"],
        limitation: "The manual simulator check covers the declared HTTPS path.",
        verification: "verified"
      },
      {
        id: "acl-boundary-01",
        publicWording:
          "After the rollback, guests still could not reach the admin network.",
        evidenceRefs: ["acl-rollback"],
        limitation: "This is Packet Tracer corroboration, not physical Cisco hardware execution.",
        verification: "verified"
      }
    ],
    evidence: [
      {
        id: "acl-topology",
        title: "The lab network",
        kind: "diagram",
        caption:
          "Users, admin, servers, and guests. Batfish and Packet Tracer use the same addresses and are meant to apply the same rules.",
        claimIds: ["acl-change-01"],
        privacyClass: "public-sanitized",
        role: "derived-visual",
        origin: "derived",
        proofValue: "explanation",
        src: "/work-assets/evidence/network-access-control/packet-tracer/topology.svg",
        width: 1200,
        height: 760,
        download: "/work-assets/evidence/network-access-control/release-manifest.json",
        alt: "Four-zone access-control lab with users, admin, servers, and guests connected through a routed boundary"
      },
      {
        id: "acl-failure",
        title: "The rule that blocked users",
        kind: "command",
        caption:
          "The deny sits above the permit for the same traffic. It counted 12 matches while the user’s request timed out.",
        claimIds: ["acl-change-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/network-access-control/packet-tracer/cli-transcript.md",
        sha256: "6dff04bb5a7a155cd863fa90e17b6d30735bd0f2f6dfe273f4daead65ba65e5b",
        excerpt:
          "edge-r1-pt#show access-lists USERS_IN\nExtended IP access list USERS_IN\n    deny tcp 10.20.10.0 0.0.0.255 host 10.20.30.80 eq 443 (12 match(es))\n    permit tcp 10.20.10.0 0.0.0.255 host 10.20.30.80 eq 443\n    permit udp 10.20.10.0 0.0.0.255 host 10.20.30.53 eq domain\n    permit tcp 10.20.10.0 0.0.0.255 host 10.20.30.53 eq domain\n    permit tcp 10.20.10.0 0.0.0.255 host 10.20.30.90 eq 445\n    deny tcp 10.20.10.0 0.0.0.255 10.20.20.0 0.0.0.255 eq 3389\n    deny tcp 10.20.10.0 0.0.0.255 10.20.30.0 0.0.0.255 eq 22\n    permit ip any any"
      },
      {
        id: "acl-correction",
        title: "The same list after the fix",
        kind: "command",
        caption:
          "With sequence 5 removed, the permit handles the request again and counts 6 matches.",
        claimIds: ["acl-change-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/network-access-control/packet-tracer/cli-transcript.md",
        sha256: "6dff04bb5a7a155cd863fa90e17b6d30735bd0f2f6dfe273f4daead65ba65e5b",
        excerpt:
          "edge-r1-pt#show access-lists USERS_IN\nExtended IP access list USERS_IN\n    permit tcp 10.20.10.0 0.0.0.255 host 10.20.30.80 eq 443 (6 match(es))\n    permit udp 10.20.10.0 0.0.0.255 host 10.20.30.53 eq domain\n    permit tcp 10.20.10.0 0.0.0.255 host 10.20.30.53 eq domain\n    permit tcp 10.20.10.0 0.0.0.255 host 10.20.30.90 eq 445\n    deny tcp 10.20.10.0 0.0.0.255 10.20.20.0 0.0.0.255 eq 3389\n    deny tcp 10.20.10.0 0.0.0.255 10.20.30.0 0.0.0.255 eq 22\n    permit ip any any"
      },
      {
        id: "acl-rollback",
        title: "Rollback check",
        kind: "result",
        caption:
          "The lab was reset and run again. Users reached the server and guests were still blocked from admin.",
        claimIds: ["acl-boundary-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/network-access-control/packet-tracer/evidence-record.json",
        sha256: "e0e116835ae89a4ec276bb0ab02c26008909a5d8f6a24fd29398d22ebc00d184",
        excerpt:
          "Users to server HTTPS : Pass\nAdmin to server ICMP  : Pass\nGuest to admin ICMP   : Denied\nGUESTS_IN deny matches: 4"
      },
      {
        id: "acl-public-package",
        title: "File list",
        kind: "record",
        caption:
          "The 19 published files, with the size and SHA-256 checksum of each.",
        claimIds: ["acl-change-01", "acl-boundary-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/network-access-control/release-manifest.json",
        sha256: "5cf6ad0b8ad5c9c7130ee291312577f04af533f6215bc2a5de057fe6485c28ea",
        excerpt:
          "Public package\n• 19 indexed files\n• Batfish state evaluations\n• Packet Tracer transcript and screenshots\n• source provenance\n• SHA-256 values"
      },
      {
        id: "acl-baseline-screen",
        title: "Before the fault",
        kind: "diagram",
        caption:
          "The server page loads in Packet Tracer before the extra deny is added.",
        claimIds: ["acl-change-01"],
        privacyClass: "public-sanitized",
        role: "execution-proof",
        origin: "captured",
        proofValue: "execution",
        src: "/work-assets/evidence/network-access-control/packet-tracer/screenshots/baseline-users-https-pass.png",
        width: 700,
        height: 708,
        download: "/work-assets/evidence/network-access-control/packet-tracer/screenshots/baseline-users-https-pass.png",
        sha256: "bf8c7d4729a972c834186e9ea3b4d5c0be8e2ba4edcf95d17cdb12dd8e79c26f",
        alt: "Packet Tracer workstation browser showing the baseline HTTPS page"
      },
      {
        id: "acl-timeout-screen",
        title: "With the fault",
        kind: "diagram",
        caption:
          "The same PC times out once the extra deny is in place.",
        claimIds: ["acl-change-01"],
        privacyClass: "public-sanitized",
        role: "execution-proof",
        origin: "captured",
        proofValue: "execution",
        src: "/work-assets/evidence/network-access-control/packet-tracer/screenshots/broken-users-https-timeout.png",
        width: 700,
        height: 708,
        download: "/work-assets/evidence/network-access-control/packet-tracer/screenshots/broken-users-https-timeout.png",
        sha256: "52ea2ac6445dc9c2113dfd08e9deb615547c457085674f663f1d68279d28c338",
        alt: "Packet Tracer workstation browser showing the HTTPS request timeout"
      },
      {
        id: "acl-deny-counter-screen",
        title: "The deny counter",
        kind: "diagram",
        caption:
          "The extra deny counted 12 matches, which ties the timeout to that one line.",
        claimIds: ["acl-change-01"],
        privacyClass: "public-sanitized",
        role: "execution-proof",
        origin: "captured",
        proofValue: "execution",
        src: "/work-assets/evidence/network-access-control/packet-tracer/screenshots/broken-router-deny-counter.png",
        width: 700,
        height: 708,
        download: "/work-assets/evidence/network-access-control/packet-tracer/screenshots/broken-router-deny-counter.png",
        sha256: "3c39e3336a03d659a7c7f24dd362cdeade4e1f2d3e314562af75a08a0df92c57",
        alt: "Packet Tracer router command output showing 12 matches on the inserted deny"
      },
      {
        id: "acl-corrected-screen",
        title: "After the fix",
        kind: "diagram",
        caption:
          "With sequence 5 removed, the same PC loads the page again.",
        claimIds: ["acl-change-01"],
        privacyClass: "public-sanitized",
        role: "execution-proof",
        origin: "captured",
        proofValue: "execution",
        src: "/work-assets/evidence/network-access-control/packet-tracer/screenshots/corrected-users-https-pass.png",
        width: 700,
        height: 708,
        download: "/work-assets/evidence/network-access-control/packet-tracer/screenshots/corrected-users-https-pass.png",
        sha256: "b25b81bc883ce48a1ca871924eb4de7adc084602ac5558edce765ca27856f17c",
        alt: "Packet Tracer workstation browser showing the restored HTTPS page"
      },
      {
        id: "acl-permit-counter-screen",
        title: "The permit counter",
        kind: "diagram",
        caption:
          "The permit that should handle this traffic counted six matches after the fix.",
        claimIds: ["acl-change-01"],
        privacyClass: "public-sanitized",
        role: "execution-proof",
        origin: "captured",
        proofValue: "execution",
        src: "/work-assets/evidence/network-access-control/packet-tracer/screenshots/corrected-router-permit-counter.png",
        width: 700,
        height: 708,
        download: "/work-assets/evidence/network-access-control/packet-tracer/screenshots/corrected-router-permit-counter.png",
        sha256: "2dd21e7cbdd74e6fb011d53cac09fd38fea539709d29e9cfef112fe75ba6d4bd",
        alt: "Packet Tracer router command output showing six matches on the intended permit"
      },
      {
        id: "acl-guest-boundary-screen",
        title: "Guests still blocked",
        kind: "diagram",
        caption:
          "After the rollback, the guest PC still cannot reach the admin network.",
        claimIds: ["acl-boundary-01"],
        privacyClass: "public-sanitized",
        role: "execution-proof",
        origin: "captured",
        proofValue: "execution",
        src: "/work-assets/evidence/network-access-control/packet-tracer/screenshots/rollback-guest-to-admin-denied.png",
        width: 700,
        height: 708,
        download: "/work-assets/evidence/network-access-control/packet-tracer/screenshots/rollback-guest-to-admin-denied.png",
        sha256: "633cf585b94ab9332b8d071b232f55a2761b75cb451756ad51524ff50e335b7d",
        alt: "Packet Tracer guest workstation showing the admin network test remained denied"
      }
    ],
    matrixHeadings: { check: "Traffic in the Batfish model", failure: "With the fault", corrected: "After the fix" },
    matrix: [
      { check: "Users to server HTTPS", failure: "Denied", corrected: "Allowed" },
      { check: "Admin to server", failure: "Allowed", corrected: "Allowed" },
      { check: "Guest to admin", failure: "Denied", corrected: "Denied" },
      { check: "All 15 checks", failure: "14 as intended", corrected: "15 as intended" }
    ],
    visualization: {
      title: "Compare the ACL before and after the deny rule.",
      description:
        "The selected state follows user HTTPS through the ACL boundary. The guest-to-admin boundary stays visible as a negative check.",
      depth: "layered",
      nodes: [
        { id: "users", label: "User request", detail: "HTTPS from 10.20.10.0/24" },
        { id: "acl", label: "USERS_IN", detail: "First matching rule" },
        { id: "server", label: "HTTPS server", detail: "10.20.30.80:443" },
        { id: "guest", label: "Guest to admin", detail: "Checked in the Batfish model" }
      ],
      states: [
        {
          id: "baseline",
          phase: "before",
          label: "Baseline",
          summary: "Users can open the server’s page. In the model, guests cannot reach the admin network.",
          artifactIds: ["acl-baseline-screen"],
          checks: { users: ["normal", "Sent"], acl: ["normal", "Permitted"], server: ["normal", "Page loaded"], guest: ["normal", "Denied"] }
        },
        {
          id: "inserted-fault",
          phase: "fault",
          label: "With the fault",
          summary: "The extra deny matches first, so the page times out and the request never reaches the server.",
          artifactIds: ["acl-timeout-screen", "acl-deny-counter-screen"],
          checks: { users: ["normal", "Sent"], acl: ["failed", "Denied"], server: ["unknown", "Not reached"], guest: ["normal", "Denied"] }
        },
        {
          id: "correction",
          phase: "fixed",
          label: "After the fix",
          summary: "With sequence 5 removed, the permit matches and the page loads. A guest ping to admin was blocked on the restored baseline.",
          artifactIds: ["acl-corrected-screen", "acl-permit-counter-screen", "acl-guest-boundary-screen"],
          checks: { users: ["normal", "Sent"], acl: ["changed", "Permitted"], server: ["normal", "Page loaded"], guest: ["normal", "Denied"] }
        }
      ]
    }
  },
  {
    number: "03",
    slug: "dhcp-failure-isolation",
    title: "DHCP failure isolation",
    tier: "supporting",
    kind: "executed-lab",
    releaseState: "published",
    presentation: "packet",
    discipline: "IT support · DHCP · Packet evidence",
    summary:
      "A controlled DHCP run separates a missing offer, incorrect lease options, and two servers answering the same transaction.",
    employerValue:
      "The packet sequence separates no response, incorrect lease options, and two responding servers.",
    ownership:
      "Isolated service and client states, each packet exchange, the DHCP fields that distinguish the failures, and a post-correction capture.",
    environment: ["Kea DHCP", "BusyBox udhcpc", "TShark", "Linux namespaces"],
    status: {
      completion: "Complete within stated scope",
      execution: "Isolated ARM64 Linux packet lab",
      review: "Analyzer replay and manifest review",
      publication: "Selected evidence on this page",
      evidenceLevel: "E3"
    },
    question:
      "Did the client receive no offer, accept incorrect network options, or choose between two DHCP servers?",
    approach: [
      "Capture the complete client exchange inside an isolated lab with no default route.",
      "Change one server condition at a time.",
      "Read the message type, transaction, server identifier, router, and DNS fields.",
      "Restore the intended service state and capture a new expected four-message exchange."
    ],
    outcome:
      "The captured exchanges separated an absent response, a completed lease with incorrect options, and a transaction with two responding servers. A clean repeat restored one expected offer with the reviewed router and DNS values.",
    limitation:
      "One isolated Linux server and client. Windows clients, DHCP relay, and production DHCP are out of scope. The downloads are sanitized reports made from the captures.",
    claims: [
      {
        id: "dhcp-01",
        publicWording:
          "The captures show three different faults: no offer, the wrong router and DNS settings, and two servers answering one request.",
        evidenceRefs: [
          "dhcp-flow",
          "dhcp-no-offer",
          "dhcp-wrong-options",
          "dhcp-faults",
          "dhcp-retest"
        ],
        limitation:
          "The evidence comes from an isolated Linux lab; raw packet captures remain private.",
        verification: "lab-demonstrated"
      }
    ],
    evidence: [
      {
        id: "dhcp-flow",
        title: "A normal exchange",
        kind: "record",
        caption:
          "All four messages are there, with the expected router and DNS.",
        claimIds: ["dhcp-01"],
        privacyClass: "public-sanitized",
        role: "execution-proof",
        origin: "derived",
        proofValue: "execution",
        excerpt:
          "Finding types : none\nDORA          : complete\nRouter        : 198.51.100.1\nDNS           : 198.51.100.10",
        download:
          "/work-assets/evidence/dhcp-native-v10/scenarios/baseline.json",
        sha256: "f9d32659d6e52b59159b9aa3da9216d14a159e1ea02dd62e59055594424944c3"
      },
      {
        id: "dhcp-no-offer",
        title: "No offer",
        kind: "result",
        caption:
          "The client asked, the capture ran past the time a reply should take, and no offer came.",
        claimIds: ["dhcp-01"],
        privacyClass: "public-sanitized",
        role: "execution-proof",
        origin: "derived",
        proofValue: "execution",
        excerpt:
          "Finding       : no_offer\nDiscover      : present\nOffer         : absent\nCapture state : complete",
        download:
          "/work-assets/evidence/dhcp-native-v10/scenarios/no-offer.json",
        sha256: "852490152803ea1ecb7bd77ebcd4e0d9981557ed7d04f191fa974634a8f507b1"
      },
      {
        id: "dhcp-wrong-options",
        title: "Wrong options",
        kind: "result",
        caption:
          "The client got a lease, but the router and DNS values were not the ones this lab should hand out.",
        claimIds: ["dhcp-01"],
        privacyClass: "public-sanitized",
        role: "execution-proof",
        origin: "derived",
        proofValue: "execution",
        excerpt:
          "DORA            : complete\nObserved router : 198.51.100.254\nObserved DNS    : 192.0.2.53\nFinding         : incorrect_option",
        download:
          "/work-assets/evidence/dhcp-native-v10/scenarios/incorrect-options.json",
        sha256: "35256ba153a908d72578f76c8bcc23385ec546a0d5c67613d44df869cc83e5b0"
      },
      {
        id: "dhcp-faults",
        title: "Two servers",
        kind: "result",
        caption:
          "Two servers answered one request. The client picked the right one, but the other was offering a different router and DNS.",
        claimIds: ["dhcp-01"],
        privacyClass: "public-sanitized",
        role: "execution-proof",
        origin: "derived",
        proofValue: "execution",
        excerpt:
          "Offer servers : 198.51.100.2, 198.51.100.3\nSelected       : 198.51.100.2\nFindings       : competing_offers, incorrect_option",
        download:
          "/work-assets/evidence/dhcp-native-v10/scenarios/competing-server.json",
        sha256: "28faa7bae104a5ea5db6a56fb6f3fa05c01b914e1ba772a2ca640123564f33fb"
      },
      {
        id: "dhcp-retest",
        title: "Clean retest",
        kind: "record",
        caption:
          "A separate capture with one server, all four messages, and the right router and DNS.",
        claimIds: ["dhcp-01"],
        privacyClass: "public-sanitized",
        role: "execution-proof",
        origin: "derived",
        proofValue: "execution",
        excerpt:
          "Finding types : none\nDORA          : complete\nSelected      : 198.51.100.2\nRouter / DNS  : expected",
        download:
          "/work-assets/evidence/dhcp-native-v10/scenarios/clean-repeat.json",
        sha256: "0c5b743b66e7d76e31d3c04a3438f407fbefc8741c8b7374abb51c2fdc914e18"
      }
    ],
    visualization: {
      title: "Read the exchange before changing the service.",
      description:
        "The same client symptom can stop at a different packet or complete with the wrong options.",
      depth: "flat",
      nodes: [
        { id: "discover", label: "Discover", detail: "Client asks for a lease" },
        { id: "offer", label: "Offer", detail: "Server proposes an address" },
        { id: "request", label: "Request", detail: "Client picks an offer" },
        { id: "ack", label: "ACK", detail: "Server confirms the lease" }
      ],
      states: [
        {
          id: "no-offer",
          phase: "fault",
          label: "No offer",
          summary: "The client asks, and no server answers.",
          artifactIds: ["dhcp-no-offer"],
          checks: { discover: ["normal", "Sent"], offer: ["failed", "None"], request: ["unknown", "Not sent"], ack: ["unknown", "Not sent"] }
        },
        {
          id: "wrong-options",
          phase: "fault",
          label: "Wrong options",
          summary: "The client gets a lease, but with the wrong router and the wrong DNS server.",
          artifactIds: ["dhcp-wrong-options"],
          checks: { discover: ["normal", "Sent"], offer: ["changed", "Wrong values"], request: ["normal", "Sent"], ack: ["changed", "Wrong values"] }
        },
        {
          id: "two-servers",
          phase: "fault",
          label: "Two servers",
          summary: "The client picked the right server and got a good lease. The risk is the second server, which offered the wrong router and DNS.",
          artifactIds: ["dhcp-faults"],
          checks: { discover: ["normal", "Sent"], offer: ["changed", "Two offers"], request: ["normal", "Sent to .2"], ack: ["normal", "From .2"] }
        },
        {
          id: "retest",
          phase: "fixed",
          label: "After the fix",
          summary: "One server answers, with the right router and DNS server.",
          artifactIds: ["dhcp-retest", "dhcp-flow"],
          checks: { discover: ["normal", "Sent"], offer: ["normal", "Right values"], request: ["normal", "Sent"], ack: ["normal", "Right values"] }
        }
      ]
    }
  },
  {
    number: "04",
    slug: "packet-triage-library",
    title: "Four packet captures, four network faults",
    tier: "supporting",
    kind: "executed-lab",
    releaseState: "published",
    presentation: "notes",
    discipline: "Networking · TShark · Troubleshooting",
    summary:
      "Four short cases cover DNS failure, a TCP reset, duplicate-IP ARP, and path MTU, each with a post-change capture.",
    employerValue:
      "Each note identifies the frames that explain the symptom and keeps the post-change capture separate.",
    ownership:
      "The synthetic cases, protocol fields that explain each symptom, failure and post-change captures, and the support interpretation.",
    environment: ["TShark", "tcpdump", "Capinfos", "Python"],
    status: {
      completion: "Complete within stated scope",
      execution: "Isolated ARM64 packet lab",
      review: "Field extraction and manifest review",
      publication: "Selected evidence on this page",
      evidenceLevel: "E3"
    },
    question:
      "Which small set of frames explains the symptom, and what separate capture shows that the condition changed?",
    approach: [
      "State where the capture was taken and what the user observed.",
      "Select only the protocol fields needed to test the suspected fault.",
      "Record the exact change outside the capture.",
      "Use a separate post-change capture to confirm the new result."
    ],
    outcome:
      "The packet fields distinguish name-resolution failure, a refused TCP connection, duplicate-IP ownership, and path-MTU failure. Each case includes a separate post-change capture.",
    limitation:
      "Each case ran in an isolated ARM64 lab. Live monitoring and wider incident response are out of scope. The downloads are sanitized results made from the captures.",
    claims: [
      {
        id: "packet-notes-01",
        publicWording:
          "Each case ties what the user saw to the packet fields that explain it, then checks a new capture taken after the change.",
        evidenceRefs: ["packet-dns", "packet-tcp", "packet-arp", "packet-mtu"],
        limitation:
          "The cases use owned lab endpoints and documentation addresses; raw packet captures remain private.",
        verification: "lab-demonstrated"
      }
    ],
    evidence: [
      {
        id: "packet-dns",
        title: "DNS failure and retest",
        kind: "record",
        caption:
          "The failure response returns NXDOMAIN. A separate post-change capture returns a successful response and the expected documentation address.",
        claimIds: ["packet-notes-01"],
        privacyClass: "public-sanitized",
        role: "execution-proof",
        origin: "derived",
        proofValue: "execution",
        excerpt:
          "Failure     : rcode 3, NXDOMAIN\nPost-change : rcode 0, A 198.51.100.11",
        download:
          "/work-assets/evidence/packet-native-v11/cases/dns-failure/validation.json",
        sha256: "a987daff75b093ff06f9f1b89b1d8f142a08028a3648d9ca70d393516292c92a"
      },
      {
        id: "packet-tcp",
        title: "TCP reset and retest",
        kind: "record",
        caption:
          "The failure capture contains a server-side reset. The post-change capture has no reset and carries the test payload in both directions.",
        claimIds: ["packet-notes-01"],
        privacyClass: "public-sanitized",
        role: "execution-proof",
        origin: "derived",
        proofValue: "execution",
        excerpt:
          "Failure     : reset frame present\nPost-change : zero resets, echo verified",
        download:
          "/work-assets/evidence/packet-native-v11/cases/tcp-reset-retransmission/validation.json",
        sha256: "c190edb4bc5817a30ad78293a3b7515cfcb23b2cb9d5159e087859ef2fa2f547"
      },
      {
        id: "packet-arp",
        title: "Duplicate-IP ARP and retest",
        kind: "record",
        caption:
          "The failure record associates one IPv4 address with two hardware addresses. The post-change record shows one remaining owner.",
        claimIds: ["packet-notes-01"],
        privacyClass: "public-sanitized",
        role: "execution-proof",
        origin: "derived",
        proofValue: "execution",
        excerpt:
          "Failure owners     : 2\nPost-change owners : 1",
        download:
          "/work-assets/evidence/packet-native-v11/cases/arp-duplicate-ip/validation.json",
        sha256: "aaa81f93099abc32d5f8c0d7f11e3180c2f5e99fe0aaa96aee66847417fc3fe2"
      },
      {
        id: "packet-mtu",
        title: "Path MTU failure and retest",
        kind: "record",
        caption:
          "The failure record contains ICMP type 3, code 4 with a next-hop MTU. The same test payload is delivered in the post-change capture.",
        claimIds: ["packet-notes-01"],
        privacyClass: "public-sanitized",
        role: "execution-proof",
        origin: "derived",
        proofValue: "execution",
        excerpt:
          "Failure     : ICMP type 3, code 4, MTU 1200\nPost-change : same DF payload delivered",
        download:
          "/work-assets/evidence/packet-native-v11/cases/icmp-path-mtu/validation.json",
        sha256: "358e2427b27cc6412462b1ad7f6851a9e2dc687b709d8372402008fe7679563f"
      },
      {
        id: "packet-tools",
        title: "Analyzer provenance",
        kind: "record",
        caption:
          "This shared analyzer record covers the four cases on this page and one DHCP validation published separately. It lists tool versions, selected fields, sanitized arguments, exit status, and output digests.",
        claimIds: [],
        privacyClass: "public-sanitized",
        role: "execution-proof",
        origin: "derived",
        proofValue: "execution",
        excerpt:
          "TShark / Capinfos : Wireshark 4.6.7\nArguments          : sanitized\nExit status        : 0",
        download:
          "/work-assets/evidence/packet-native-v11/tool-provenance.json",
        sha256: "c9706b2884113a4d1c0e911e448a6f0bebbc7135a2cc8cbe4b6a8b434393c28a"
      }
    ],
    visualization: {
      title: "Four separate captures.",
      description: "Each state shows one case and the field that explains it. The last one shows all four after the change.",
      nodes: [
        { id: "dns", label: "DNS", detail: "Response code" },
        { id: "tcp", label: "TCP", detail: "Reset frames" },
        { id: "arp", label: "ARP", detail: "Owners of one address" },
        { id: "mtu", label: "Path MTU", detail: "Delivery of a large packet" }
      ],
      states: [
        {
          id: "dns",
          phase: "fault",
          label: "DNS",
          summary: "The name server answers, but says the name does not exist (NXDOMAIN).",
          artifactIds: ["packet-dns"],
          checks: { dns: ["failed", "NXDOMAIN"], tcp: ["unknown", "Separate case"], arp: ["unknown", "Separate case"], mtu: ["unknown", "Separate case"] }
        },
        {
          id: "tcp",
          phase: "fault",
          label: "TCP",
          summary: "The server answers the connection attempt on port 9999 with a reset.",
          artifactIds: ["packet-tcp"],
          checks: { dns: ["unknown", "Separate case"], tcp: ["failed", "Reset"], arp: ["unknown", "Separate case"], mtu: ["unknown", "Separate case"] }
        },
        {
          id: "arp",
          phase: "fault",
          label: "ARP",
          summary: "Two hardware addresses answer for the same IP address. It takes both replies to see it.",
          artifactIds: ["packet-arp"],
          checks: { dns: ["unknown", "Separate case"], tcp: ["unknown", "Separate case"], arp: ["failed", "2 MACs"], mtu: ["unknown", "Separate case"] }
        },
        {
          id: "mtu",
          phase: "fault",
          label: "MTU",
          summary: "One packet is too big for the path. The reply, ICMP type 3, code 4, says the next hop takes 1,200 bytes.",
          artifactIds: ["packet-mtu"],
          checks: { dns: ["unknown", "Separate case"], tcp: ["unknown", "Separate case"], arp: ["unknown", "Separate case"], mtu: ["failed", "Too big"] }
        },
        {
          id: "retest",
          phase: "fixed",
          label: "Retest",
          summary: "I captured each case again after its change. None of the four faults appears.",
          artifactIds: ["packet-dns", "packet-tcp", "packet-arp", "packet-mtu"],
          checks: { dns: ["normal", "Resolved"], tcp: ["normal", "No reset"], arp: ["normal", "1 MAC"], mtu: ["normal", "Delivered"] }
        }
      ]
    },
    notes: [
      {
        title: "DNS name failure",
        symptom: "The service could not be opened by name.",
        evidence: "The DNS response returned NXDOMAIN for the requested record.",
        result: "A new capture returned the expected A record.",
        limitation: "Why the DNS record was wrong in the first place."
      },
      {
        title: "TCP reset",
        symptom: "A connection to port 9999 was refused right away.",
        evidence: "The server answered the connection attempt with a TCP reset.",
        result:
          "A new capture has no reset, and the test data goes through in both directions.",
        limitation: "What was changed in the application’s settings."
      },
      {
        title: "Duplicate-IP ARP",
        symptom: "Two devices answered for the same address.",
        evidence: "ARP replies gave two different MAC addresses for one IPv4 address.",
        result: "A new capture showed only one device with that address.",
        limitation: "Any change on a switch."
      },
      {
        title: "Path MTU",
        symptom: "A large packet was not delivered.",
        evidence: "ICMP type 3, code 4 said the packet was too big for the path and needed fragmenting.",
        result: "A new capture delivered the same test data without that message.",
        limitation: "Every possible cause of an MTU problem. This is one of them."
      }
    ]
  },
  {
    number: "F3",
    slug: "intune-win32-deployment",
    title: "Intune Win32 application deployment failure",
    tier: "flagship",
    kind: "executed-lab",
    releaseState: "withheld",
    presentation: "intune",
    discipline: "Endpoint management · Intune · Windows 11",
    summary:
      "A candidate lab for tracing a failed Win32 application deployment from assignment and detection logic to client-side Intune Management Extension evidence.",
    employerValue:
      "A corrected detection rule would need to be supported by the failed state, the decisive client log, and a separate successful detection retest.",
    ownership:
      "This scope is reserved for a dedicated lab tenant and disposable Windows device. It is not presented as completed work.",
    environment: ["Dedicated lab tenant", "Microsoft Intune", "Windows 11 ARM64", "Win32 app"],
    status: {
      completion: "Blocked by execution gate",
      execution: "No completed lab run",
      review: "Publication gate defined",
      publication: "Withheld",
      evidenceLevel: "E0"
    },
    question:
      "Why did an assigned Win32 application fail to report as installed, and which detection or applicability check made that decision?",
    approach: [
      "Use a dedicated tenant and a disposable device with no employer or personal production data.",
      "Package a harmless application and record a healthy assignment baseline.",
      "Introduce one controlled detection-rule fault and collect the failed management and client states.",
      "Correct only the known rule, force a new evaluation, and capture a separate successful detection retest. Use an explicit uninstall or a fresh device only if the lab is meant to prove a clean reinstall.",
      "Retire the test device, remove the assignment, and record cleanup before publication."
    ],
    outcome:
      "No public outcome is claimed. The route stays unbuilt until the failure, decisive log, correction, retest, and cleanup records exist.",
    limitation:
      "This candidate does not claim production deployment, Autopilot ownership, employer execution, tenant scale, or business impact.",
    claims: [],
    evidence: [],
    sources: [
      {
        id: "intune-win32-troubleshoot",
        title: "Troubleshoot Win32 app issues",
        publisher: "Microsoft Learn",
        url: "https://learn.microsoft.com/en-ie/intune/intune-service/apps/apps-win32-troubleshoot",
        supports: "Client logs, application detection, applicability, and ARM64 support."
      },
      {
        id: "intune-win32-add-assign",
        title: "Add and assign Win32 apps",
        publisher: "Microsoft Learn",
        url: "https://learn.microsoft.com/en-us/intune/app-management/deployment/add-win32",
        supports: "Assignment, requirement, and detection-rule behavior."
      }
    ]
  },
  {
    number: "F4",
    slug: "active-directory-recovery",
    title: "Active Directory secure-channel and Group Policy recovery",
    tier: "flagship",
    kind: "executed-lab",
    releaseState: "withheld",
    presentation: "directory",
    discipline: "Windows Server · Active Directory · Group Policy",
    summary:
      "A candidate isolated-domain lab for separating DNS reachability from a broken workstation trust relationship and validating policy after repair.",
    employerValue:
      "A completed record would need to show the failed trust state, the deciding checks, the repair, a rebooted sign-in, and applied policy.",
    ownership:
      "This scope is reserved for an isolated Windows Server and Windows 11 lab. It is not presented as completed work.",
    environment: ["Windows Server Core evaluation", "Active Directory Domain Services", "DNS", "Windows 11"],
    status: {
      completion: "Blocked by execution gate",
      execution: "No completed lab run",
      review: "Publication gate defined",
      publication: "Withheld",
      evidenceLevel: "E0"
    },
    question:
      "Can the client reach the correct domain services, and is the failure caused by DNS, the workstation secure channel, or policy processing?",
    approach: [
      "Build a two-machine domain on an isolated network and record a healthy baseline.",
      "Introduce one controlled trust failure without changing the client DNS configuration.",
      "Collect DNS, domain-controller, secure-channel, event, and policy evidence before repair.",
      "Repair the workstation trust, reboot, sign in with the test account, and run a separate policy retest.",
      "Restore or remove the disposable machines and retain only sanitized evidence."
    ],
    outcome:
      "No public outcome is claimed. The route stays unbuilt until native failure, repair, reboot, policy retest, and cleanup evidence pass review.",
    limitation:
      "This candidate does not claim production administration, replication, high availability, employer execution, or formal L3 ownership.",
    claims: [],
    evidence: [],
    sources: [
      {
        id: "ad-domain-join",
        title: "Join a computer to a domain",
        publisher: "Microsoft Learn",
        url: "https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/join-computer-to-domain",
        supports: "Secure-channel tests and repair guidance."
      },
      {
        id: "ad-domain-join-troubleshooting",
        title: "Active Directory domain join troubleshooting guidance",
        publisher: "Microsoft Learn",
        url: "https://learn.microsoft.com/en-in/troubleshoot/windows-server/active-directory/active-directory-domain-join-troubleshooting-guidance",
        supports: "Netsetup logging, DNS dependencies, and domain-join evidence."
      }
    ]
  },
  {
    number: "N1",
    slug: "macos-enrollment-filevault",
    title: "macOS enrollment and FileVault support guide",
    tier: "technical-note",
    kind: "technical-note",
    releaseState: "published",
    presentation: "macos",
    discipline: "Technical note · macOS · Intune · FileVault",
    summary:
      "This guide helps locate where a Mac stopped: enrollment, policy delivery, FileVault, or recovery-key handling.",
    employerValue:
      "The next action depends on where the enrollment or encryption path stopped and whether device-owner or administrator approval is required.",
    ownership:
      "Support checkpoints mapped from Microsoft and Apple deployment guidance. This is a source-based guide, not a managed-tenant lab.",
    environment: ["macOS", "Microsoft Intune guidance", "Apple deployment guidance"],
    status: {
      completion: "Research note",
      execution: "Not an executed lab",
      review: "Primary-source technical review",
      publication: "Cited sources and labelled aids",
      evidenceLevel: "source-cited"
    },
    question:
      "A Mac is not receiving policy, or the user cannot unlock the disk. Where did the process stop?",
    processHeading: "Separate enrollment state from encryption state before changing either.",
    evidenceHeading: "Diagrams and worksheets tied to the source guidance.",
    evidenceDescription:
      "The records below explain the support path. They are examples, not screenshots or output from a managed Mac.",
    matrixHeadings: {
      check: "Checkpoint",
      failure: "What to collect",
      corrected: "Limit"
    },
    approach: [
      "Confirm who owns the Mac and which enrollment method should apply. Personal enrollment, Automated Device Enrollment, and direct enrollment have different prerequisites.",
      "Check that the Apple MDM push certificate is active. For Company Portal enrollment, confirm that the user approved the management profile and returned to Company Portal to finish registration.",
      "Treat FileVault as a separate check. Confirm the encryption state, whether the account can unlock the volume, and whether an approved recovery key is escrowed.",
      "Stop before removing management, wiping the Mac, displaying a recovery key, or changing encryption without authorization and a recovery plan."
    ],
    outcome:
      "The note identifies the next safe check and makes the handoff boundary explicit.",
    limitation:
      "Triage and handoff. Live enrollment, tenant administration, and device recovery are out of scope.",
    claims: [
      {
        id: "mac-note-01",
        publicWording:
          "Device ownership, MDM registration, FileVault status, and recovery-key handling must be checked separately.",
        evidenceRefs: ["mac-flow", "mac-checks", "mac-boundary"],
        sourceRefs: ["mac-intune-enrollment", "mac-filevault-management"],
        limitation: "The workflow is based on cited vendor guidance.",
        verification: "source-cited"
      }
    ],
    evidence: [
      {
        id: "mac-flow",
        title: "Enrollment sequence",
        kind: "record",
        caption:
          "The order to check in. Stop at the first step that is not complete.",
        claimIds: ["mac-note-01"],
        privacyClass: "public-sanitized",
        role: "deterministic-illustration",
        items: [
          { label: "01", value: "Confirm device ownership" },
          { label: "02", value: "Identify the approved enrollment method" },
          { label: "03", value: "Check MDM registration" },
          { label: "04", value: "Check policy receipt" },
          { label: "05", value: "Check FileVault and key escrow separately" }
        ],
        excerpt:
          "[support map]\nOwnership → enrollment method → MDM registration\n          → policy check → FileVault state → key escrow"
      },
      {
        id: "mac-checks",
        title: "Support worksheet",
        kind: "record",
        caption:
          "What to write down before removing a profile or changing encryption.",
        claimIds: ["mac-note-01"],
        privacyClass: "public-sanitized",
        role: "deterministic-illustration",
        items: [
          { label: "Enrollment method", value: "Expected or unknown" },
          { label: "Management profile", value: "Present or missing" },
          { label: "Registration", value: "Complete or incomplete" },
          { label: "FileVault", value: "On, off, or unknown" },
          { label: "Recovery-key escrow", value: "Confirmed or not confirmed" }
        ],
        excerpt:
          "[illustrative worksheet]\nEnrollment method : expected / unknown\nManagement profile: present / missing\nRegistration       : complete / incomplete\nFileVault state    : on / off / unknown\nRecovery-key escrow: confirmed / not confirmed"
      },
      {
        id: "mac-boundary",
        title: "When to stop and ask",
        kind: "record",
        caption:
          "Stop before anything that can remove management, show a recovery key, or put the user’s data at risk.",
        claimIds: ["mac-note-01"],
        privacyClass: "public-sanitized",
        role: "deterministic-illustration",
        items: [
          { label: "Profile removal", value: "Confirm authorization and recovery plan first" },
          { label: "Recovery key", value: "Do not display or rotate it without approval" },
          { label: "FileVault change", value: "Confirm the recovery path before changing encryption" },
          { label: "Erase or reenroll", value: "Stop until ownership and data risk are understood" }
        ],
        excerpt:
          "Stop and verify authorization before:\n• removing the management profile\n• displaying or rotating a recovery key\n• changing FileVault configuration\n• erasing or reenrolling the Mac"
      }
    ],
    matrix: [
      { check: "Ownership", failure: "Personal or organization-owned", corrected: "Use the approved enrollment path" },
      { check: "MDM registration", failure: "Profile and Company Portal state", corrected: "Tenant or APNs owner if incomplete" },
      { check: "FileVault", failure: "Encryption and unlock-user state", corrected: "Do not change it without a recovery plan" },
      { check: "Recovery key", failure: "Confirm that it is stored", corrected: "Never show or share the key" }
    ],
    sources: [
      {
        id: "mac-intune-enrollment",
        title: "Deployment guide: Enroll macOS devices in Microsoft Intune",
        publisher: "Microsoft Learn",
        url: "https://learn.microsoft.com/en-us/mem/intune-service/fundamentals/deployment-guide-enrollment-macos",
        supports: "Enrollment methods, prerequisites, and Company Portal workflow."
      },
      {
        id: "mac-filevault-management",
        title: "Manage FileVault with device management",
        publisher: "Apple Platform Deployment",
        url: "https://support.apple.com/guide/deployment/manage-filevault-with-device-management-dep0a2cb7686/1/web/1.0",
        supports: "FileVault management and recovery-key handling."
      }
    ]
  },
  {
    number: "N2",
    slug: "laptop-boot-storage-triage",
    title: "Laptop boot and storage troubleshooting guide",
    tier: "technical-note",
    kind: "technical-note",
    releaseState: "published",
    presentation: "hardware",
    discipline: "Technical note · Hardware · Windows recovery",
    summary:
      "This checklist helps decide whether a no-boot laptop needs hardware service, BitLocker recovery, or Windows repair.",
    employerValue:
      "The startup stop point determines whether to preserve evidence, obtain an approved recovery key, begin Windows recovery, or hand the device to hardware service.",
    ownership:
      "A no-boot decision path mapped from Dell and Microsoft documentation. This is a source-based guide, not a repair record.",
    environment: ["Dell diagnostics guidance", "Windows 11", "BitLocker", "Windows Recovery Environment"],
    status: {
      completion: "Research note",
      execution: "Not an executed lab",
      review: "Primary-source technical review",
      publication: "Cited sources and labelled aids",
      evidenceLevel: "source-cited"
    },
    question:
      "The laptop will not start normally. Does firmware see the drive, do preboot diagnostics report a hardware fault, is BitLocker blocking access, or is Windows failing later?",
    processHeading: "Record where startup stops before choosing a repair path.",
    evidenceHeading: "A fault tree and ticket model, not a claimed repair.",
    evidenceDescription:
      "These diagrams organize vendor guidance into a support handoff. No service tag, diagnostic result, replacement, or completed repair is claimed.",
    matrixHeadings: {
      check: "Checkpoint",
      failure: "What to record",
      corrected: "Next step"
    },
    approach: [
      "Record the exact symptom before changing anything: no power, no POST, no bootable device, BitLocker recovery, or a Windows startup failure.",
      "Check whether firmware detects the storage device. On a Dell system, run the F12 preboot diagnostics before assuming Windows is the cause.",
      "Record the diagnostic result, error code, and validation code. Keep the service tag private.",
      "If hardware passes and the drive is detected, check the BitLocker recovery state before opening Windows Recovery Environment.",
      "Do not reset, reimage, initialize, or replace the drive until recovery-key availability and data risk are understood."
    ],
    outcome:
      "The note separates hardware service, approved recovery-key handling, and Windows startup recovery into different paths.",
    limitation:
      "Triage and handoff. Part replacement, data recovery, and the repair itself are out of scope.",
    claims: [
      {
        id: "hardware-note-01",
        publicWording:
          "Firmware detection, preboot diagnostics, BitLocker state, and Windows recovery answer different parts of a no-boot ticket.",
        evidenceRefs: ["hardware-tree", "hardware-ticket", "hardware-boundary"],
        sourceRefs: [
          "hardware-dell-preboot",
          "hardware-bitlocker-recovery",
          "hardware-windows-recovery"
        ],
        limitation: "The support path is based on cited vendor guidance.",
        verification: "source-cited"
      }
    ],
    evidence: [
      {
        id: "hardware-tree",
        title: "From power-on to Windows",
        kind: "record",
        caption:
          "What to record at each point where startup can stop.",
        claimIds: ["hardware-note-01"],
        privacyClass: "public-sanitized",
        role: "deterministic-illustration",
        items: [
          { label: "Power and POST", value: "Record the exact stop point" },
          { label: "Storage detection", value: "Confirm whether firmware sees the drive" },
          { label: "Preboot diagnostics", value: "Record result, error code, and validation code" },
          { label: "BitLocker", value: "Confirm the approved recovery-key path" },
          { label: "Windows recovery", value: "Continue only when the hardware and data risks are clear" }
        ],
        excerpt:
          "[fault tree]\nPower → POST → drive detected → diagnostics\n                         ↓ pass\n                 BitLocker state → Windows RE"
      },
      {
        id: "hardware-ticket",
        title: "Example handoff",
        kind: "record",
        caption:
          "What to pass to the next team so nobody repeats a check.",
        claimIds: ["hardware-note-01"],
        privacyClass: "public-sanitized",
        role: "deterministic-illustration",
        items: [
          { label: "Symptom", value: "Record the exact startup stop" },
          { label: "Firmware drive", value: "Detected or not detected" },
          { label: "Diagnostics", value: "Result and code, with no service tag" },
          { label: "BitLocker", value: "Recovery state only" },
          { label: "Data risk", value: "Risk and approval recorded" },
          { label: "Next owner", value: "Hardware, identity, or Windows support" }
        ],
        excerpt:
          "Symptom       : [record exact startup stop]\nFirmware drive : [detected / not detected]\nDiagnostics    : [result and code, no service tag]\nBitLocker      : [recovery state only]\nData boundary  : [risk and approval recorded]\nNext owner     : [hardware / identity / Windows]"
      },
      {
        id: "hardware-boundary",
        title: "Before touching the data",
        kind: "record",
        caption:
          "Steps that can destroy data wait until they are approved and the recovery information is confirmed.",
        claimIds: ["hardware-note-01"],
        privacyClass: "public-sanitized",
        role: "deterministic-illustration",
        items: [
          { label: "Initialize or erase", value: "Stop until ownership and backup state are known" },
          { label: "Reset or reimage", value: "Stop until the recovery-key path is confirmed" },
          { label: "Replace the drive", value: "Keep the old drive’s details and follow the approved repair path" }
        ],
        excerpt:
          "Do not initialize, reset, reimage, replace, or erase\nuntil ownership, recovery-key access, backup state,\nand the authorized repair path are known."
      }
    ],
    matrix: [
      { check: "Power and POST", failure: "LED, beep, screen, and exact message", corrected: "Hardware service if POST fails" },
      { check: "Storage detection", failure: "Firmware sees drive or does not", corrected: "Protect the data before going further" },
      { check: "Preboot diagnostics", failure: "Result, error, validation code", corrected: "Hardware service if fault is reported" },
      { check: "BitLocker and WinRE", failure: "Recovery state and key availability", corrected: "Approved recovery first, then repair" }
    ],
    sources: [
      {
        id: "hardware-dell-preboot",
        title: "How to run Dell preboot diagnostics",
        publisher: "Dell Support",
        url: "https://www.dell.com/support/kbdoc/en-us/000181163/how-to-enter-the-built-in-diagnostics-32-bit-diagnostics-supportassist-epsa-epsa-and-psa",
        supports: "Preboot diagnostic workflow and result collection."
      },
      {
        id: "hardware-bitlocker-recovery",
        title: "BitLocker recovery process",
        publisher: "Microsoft Learn",
        url: "https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/recovery-process",
        supports: "Approved recovery-key handling and help-desk boundaries."
      },
      {
        id: "hardware-windows-recovery",
        title: "Windows Recovery Environment",
        publisher: "Microsoft Support",
        url: "https://support.microsoft.com/en-us/windows/windows-recovery-environment-0eb14733-6301-41cb-8d26-06a12b42770b",
        supports: "Windows startup recovery scope and encrypted-drive boundary."
      }
    ]
  },
  {
    number: "N3",
    slug: "enterprise-wifi-triage",
    title: "Enterprise Wi-Fi troubleshooting guide",
    tier: "technical-note",
    kind: "technical-note",
    releaseState: "published",
    presentation: "wifi",
    discipline: "Technical note · Wi-Fi · 802.1X · Windows",
    summary:
      "The Windows checklist moves from adapter and association through 802.1X, DHCP, gateway, DNS, and service reachability.",
    employerValue:
      "A useful handoff identifies the failed layer and preserves the client evidence for the next owner.",
    ownership:
      "A client-side checklist based on Microsoft wireless documentation. It does not cover access-point, controller, or RADIUS administration.",
    environment: ["Windows 11", "WLAN AutoConfig", "802.1X concepts", "TCP/IP"],
    status: {
      completion: "Research note",
      execution: "Not an executed lab",
      review: "Primary-source technical review",
      publication: "Cited sources and labelled aids",
      evidenceLevel: "source-cited"
    },
    question:
      "The network is visible, but the user cannot reach internal services. Did Windows associate, authenticate, receive usable IP settings, or fail later in the path?",
    processHeading: "Move from radio state to service reachability without skipping a layer.",
    evidenceHeading: "A client-side worksheet and handoff model.",
    evidenceDescription:
      "The records below are worksheets based on cited Windows commands and troubleshooting guidance. They are not captures from a corporate wireless network.",
    matrixHeadings: {
      check: "Layer",
      failure: "What to collect",
      corrected: "Likely owner"
    },
    approach: [
      "Confirm that Windows detects the wireless adapter and record the active interface, driver, configured profile, and connection state.",
      "Generate the Windows wireless report and review the WLAN AutoConfig operational log. Preserve the failure reason instead of repeatedly deleting the profile.",
      "If Windows reports a connection, inspect the assigned address, default route, DNS configuration, and direct service reachability. Record an ICMP response from the gateway if it is permitted, but do not treat no reply as decisive by itself.",
      "Hand off certificate or 802.1X failures with the client evidence. Hand off DHCP, gateway, or upstream-path failures with the client configuration already recorded."
    ],
    outcome:
      "The note narrows a wireless ticket to the endpoint, authentication path, or network path and defines the evidence for the next owner.",
    limitation:
      "The laptop’s side of the connection. Access points, controllers, certificate authorities, NPS, and RADIUS are out of scope.",
    claims: [
      {
        id: "wifi-note-01",
        publicWording:
          "Adapter status, association, authentication, IP configuration, gateway tests, and DNS each answer a different part of the ticket.",
        evidenceRefs: ["wifi-layers", "wifi-worksheet", "wifi-handoff"],
        sourceRefs: [
          "wifi-netsh",
          "wifi-8021x",
          "wifi-ipconfig",
          "wifi-ping",
          "wifi-nslookup",
          "wifi-test-netconnection"
        ],
        limitation: "The workflow is based on cited Microsoft guidance.",
        verification: "source-cited"
      }
    ],
    evidence: [
      {
        id: "wifi-layers",
        title: "Connection ladder",
        kind: "record",
        caption:
          "The order to check in. Not every Wi-Fi problem is a weak signal, so stop at the first step that fails.",
        claimIds: ["wifi-note-01"],
        privacyClass: "public-sanitized",
        role: "deterministic-illustration",
        items: [
          { label: "01", value: "Adapter detected" },
          { label: "02", value: "Associated to the expected network" },
          { label: "03", value: "802.1X authentication completed" },
          { label: "04", value: "Usable IP configuration received" },
          { label: "05", value: "Gateway and route tested" },
          { label: "06", value: "DNS and approved service tested" }
        ],
        excerpt:
          "[connection ladder]\nAdapter → association → 802.1X authentication\n        → DHCP address → gateway → DNS → service"
      },
      {
        id: "wifi-worksheet",
        title: "Command worksheet",
        kind: "command",
        caption:
          "Commands that collect the laptop’s side of the story. Fill in the parts in angle brackets.",
        claimIds: ["wifi-note-01"],
        privacyClass: "public-sanitized",
        role: "deterministic-illustration",
        excerpt:
          "netsh wlan show interfaces\nnetsh wlan show drivers\nnetsh wlan show wlanreport\nipconfig /all\nping <default-gateway>\nnslookup <approved-test-name>\nTest-NetConnection <approved-service> -Port <port>"
      },
      {
        id: "wifi-handoff",
        title: "Handoff record",
        kind: "record",
        caption:
          "A ticket layout that shows which team should pick it up next.",
        claimIds: ["wifi-note-01"],
        privacyClass: "public-sanitized",
        role: "deterministic-illustration",
        items: [
          { label: "Association", value: "State recorded" },
          { label: "Authentication", value: "Failure reason recorded" },
          { label: "IPv4 and gateway", value: "Client configuration recorded" },
          { label: "DNS and service", value: "Approved tests recorded" },
          { label: "First failed layer", value: "Endpoint, identity, or network" },
          { label: "Next owner", value: "Named support function" }
        ],
        excerpt:
          "Association state : [recorded]\nAuth failure reason: [recorded]\nIPv4 / gateway     : [recorded]\nDNS / direct test  : [recorded]\nFirst failed layer : [endpoint / identity / network]\nNext owner         : [named support function]"
      }
    ],
    matrix: [
      { check: "Adapter and association", failure: "Interface, driver, profile, state", corrected: "Endpoint support" },
      { check: "802.1X authentication", failure: "WLAN report and AutoConfig reason", corrected: "Identity or wireless owner" },
      { check: "DHCP and gateway", failure: "Address, route, and ICMP response if permitted", corrected: "No reply alone does not prove a path failure" },
      { check: "DNS and service", failure: "Resolver and direct service tests", corrected: "DNS, application, or path owner" }
    ],
    sources: [
      {
        id: "wifi-netsh",
        title: "netsh wlan",
        publisher: "Microsoft Learn",
        url: "https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/netsh-wlan",
        supports: "Wireless interface, profile, driver, and report commands."
      },
      {
        id: "wifi-8021x",
        title: "Data collection for 802.1X authentication issues",
        publisher: "Microsoft Learn",
        url: "https://learn.microsoft.com/en-us/troubleshoot/windows-client/networking/data-collection-for-troubleshooting-802-1x-authentication-issues",
        supports: "Client-side authentication evidence and escalation data."
      },
      {
        id: "wifi-ipconfig",
        title: "ipconfig",
        publisher: "Microsoft Learn",
        url: "https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ipconfig",
        supports: "Address, gateway, DHCP, and DNS configuration collection."
      },
      {
        id: "wifi-ping",
        title: "ping",
        publisher: "Microsoft Learn",
        url: "https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ping",
        supports: "ICMP echo testing. A missing reply alone does not prove the host or path is unavailable."
      },
      {
        id: "wifi-nslookup",
        title: "nslookup",
        publisher: "Microsoft Learn",
        url: "https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/nslookup",
        supports: "DNS query and resolver checks."
      },
      {
        id: "wifi-test-netconnection",
        title: "Test-NetConnection",
        publisher: "Microsoft Learn",
        url: "https://learn.microsoft.com/en-us/powershell/module/nettcpip/test-netconnection?view=windowsserver2025-ps",
        supports: "TCP port and route diagnostics from a Windows client."
      }
    ]
  },
  {
    number: "05",
    slug: "network-inventory-drift",
    title: "Network inventory drift",
    tier: "supporting",
    kind: "executed-lab",
    releaseState: "published",
    presentation: "inventory",
    discipline: "Networking · Nmap · Inventory comparison",
    summary:
      "In an isolated Docker network, an Nmap comparison identifies one missing device, one new device, one address change, and one uncertain observation.",
    employerValue:
      "The report separates confirmed changes from one uncertain observation, then returns zero findings after correction.",
    ownership:
      "The comparison tool, expected inventory, scan scope, isolated container states, reviewed output, and public package.",
    environment: ["Docker internal network", "Nmap", "Python", "Graphviz"],
    status: {
      completion: "Complete within stated scope",
      execution: "Isolated Docker and Nmap run",
      review: "Manifest and technical review",
      publication: "Selected evidence on this page",
      evidenceLevel: "E4"
    },
    question:
      "Which differences between the expected inventory and the observed target list need action, and which observation is too uncertain to treat as fact?",
    approach: [
      "Declare the expected devices, addresses, and the exact owned scan targets before execution.",
      "Record a zero-finding baseline, then introduce one missing device, one new device, one address change, and one uncertain observation.",
      "Run the same comparison after correction and after rebuilding the original state.",
      "Export only documentation addresses, sanitized topology files, result JSON, and checksums."
    ],
    processLabel: "Comparison sequence",
    processHeading:
      "Declare the expected inventory, insert the differences, then compare the corrected state.",
    outcome:
      "The inserted state produced four expected finding types. Correction, rollback, and the repeat each returned zero findings.",
    limitation:
      "A small container network, scanning only the listed addresses. Live monitoring, 802.1Q VLANs, and company networks are out of scope.",
    claims: [
      {
        id: "inventory-drift-01",
        publicWording:
          "The comparison reported four findings on three devices: one changed address, one device that did not answer, and one unlisted device whose identity was uncertain.",
        evidenceRefs: ["inventory-failure-map", "inventory-evaluation"],
        limitation: "The finding types apply only to the declared lab inventory.",
        verification: "verified"
      },
      {
        id: "inventory-retest-01",
        publicWording:
          "After the fix, the rollback, and one more repeat, the scan matched the list with zero differences.",
        evidenceRefs: ["inventory-correction-map", "inventory-evaluation"],
        limitation: "The retests use the same isolated target list and expected inventory.",
        verification: "verified"
      }
    ],
    evidence: [
      {
        id: "inventory-baseline-map",
        title: "Before any change",
        kind: "diagram",
        caption:
          "The four devices on the list, all found where they should be.",
        claimIds: ["inventory-drift-01"],
        privacyClass: "public-sanitized",
        role: "derived-visual",
        origin: "derived",
        proofValue: "explanation",
        src: "/work-assets/evidence/network-inventory-v5/baseline/topology.svg",
        width: 900,
        height: 398,
        download: "/work-assets/evidence/network-inventory-v5/baseline/drift.json",
        alt: "The original diagram of four expected devices with no differences"
      },
      {
        id: "inventory-failure-map",
        title: "What the scan found",
        kind: "diagram",
        caption:
          "The workstation moved, the printer did not answer, and a device that is not on the list did. Its identity is marked uncertain.",
        claimIds: ["inventory-drift-01"],
        privacyClass: "public-sanitized",
        role: "derived-visual",
        origin: "derived",
        proofValue: "execution",
        src: "/work-assets/evidence/network-inventory-v5/failure/topology.svg",
        width: 900,
        height: 398,
        download: "/work-assets/evidence/network-inventory-v5/failure/drift.json",
        sha256: "b40ef7754e57caf057be05468f251ee9b6e415adbfe3316e378862e27b0c93b8",
        alt: "Network inventory comparison showing four inserted difference types"
      },
      {
        id: "inventory-correction-map",
        title: "After the fix",
        kind: "diagram",
        caption:
          "All four devices are back at their listed addresses, with zero differences.",
        claimIds: ["inventory-retest-01"],
        privacyClass: "public-sanitized",
        role: "derived-visual",
        origin: "derived",
        proofValue: "execution",
        src: "/work-assets/evidence/network-inventory-v5/correction/topology.svg",
        width: 900,
        height: 398,
        download: "/work-assets/evidence/network-inventory-v5/correction/drift.json",
        sha256: "975c1811cfe39932b05061dc0a6e970108716fcffd833f799f62e462605010db",
        alt: "Corrected network inventory returned to the expected four-device state"
      },
      {
        id: "inventory-evaluation",
        title: "Results for every run",
        kind: "result",
        caption:
          "Four findings with the changes in place, then zero after the fix, the rollback, and the repeat.",
        claimIds: ["inventory-drift-01", "inventory-retest-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/network-inventory-v5/evaluation.json",
        sha256: "eaf728d70cf23a44908841498f30498fdf20d1c835b1126bd08bd7aef177fe97",
        excerpt:
          "baseline      : 0 findings\nfailure       : 4 findings\n  changed_ip · missing_device · new_device · uncertain_observation\ncorrection     : 0 findings\nrollback       : 0 findings\nclean repeat   : 0 findings"
      },
      {
        id: "inventory-package",
        title: "File list",
        kind: "record",
        caption:
          "Checksums for the published scan results, diagrams, environment record, and test output.",
        claimIds: ["inventory-drift-01", "inventory-retest-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/network-inventory-v5/SHA256SUMS.txt",
        sha256: "ba8b1dc81e9bf8e190e7e8969e094d613e5e77f0f0aa71155689617b9c83f215",
        excerpt:
          "Public package\n• state JSON and topology files\n• sanitized Nmap XML\n• environment and dependency records\n• test output and SHA-256 checksums"
      }
    ],
    visualization: {
      title: "Compare the declared and observed states.",
      description:
        "Only the four inserted differences change between the baseline and failure views.",
      depth: "layered",
      nodes: [
        { id: "router", label: "Edge router", detail: "Listed at .1" },
        { id: "workstation", label: "Workstation", detail: "Listed at .20" },
        { id: "backup", label: "Backup NAS", detail: "Listed at .30" },
        { id: "printer", label: "Printer", detail: "Listed at .50" },
        { id: "new-device", label: "Unlisted device", detail: "At .60" }
      ],
      states: [
        {
          id: "baseline",
          phase: "before",
          label: "Baseline",
          summary: "The scan covers the four listed addresses, and all four devices answer.",
          artifactIds: ["inventory-baseline-map"],
          checks: { router: ["normal", "Found"], workstation: ["normal", "Found"], backup: ["normal", "Found"], printer: ["normal", "Found"], "new-device": ["unknown", "Not scanned"] }
        },
        {
          id: "differences",
          phase: "fault",
          label: "With the changes",
          summary: "Four findings on three devices. The workstation moved, the printer did not answer this scan, and an unlisted device did.",
          artifactIds: ["inventory-failure-map", "inventory-evaluation"],
          checks: { router: ["normal", "Found"], workstation: ["changed", "Now at .21"], backup: ["normal", "Found"], printer: ["failed", "No reply"], "new-device": ["changed", "Uncertain"] }
        },
        {
          id: "retest",
          phase: "fixed",
          label: "After the fix",
          summary: "All four devices answer at their listed addresses, and the comparison finds no differences.",
          artifactIds: ["inventory-correction-map", "inventory-evaluation"],
          checks: { router: ["normal", "Found"], workstation: ["normal", "Found"], backup: ["normal", "Found"], printer: ["normal", "Found"], "new-device": ["unknown", "Not scanned"] }
        }
      ]
    }
  },
  {
    number: "06",
    slug: "tls-service-trust",
    title: "TLS certificate and hostname triage",
    tier: "supporting",
    kind: "executed-lab",
    releaseState: "published",
    presentation: "tls",
    discipline: "Systems support · TLS · OpenSSL",
    summary:
      "A loopback service test separates an untrusted issuer from a hostname mismatch, then verifies the corrected certificate and HTTPS response.",
    employerValue:
      "A reachable port is not enough. The client must trust the issuer and the requested hostname must match the certificate.",
    ownership:
      "The local certificate authority and service certificates, two failure states, handshake inspection, certificate correction, and repeated HTTPS check.",
    environment: ["macOS ARM64", "OpenSSL 3.6", "curl", "Loopback only"],
    status: {
      completion: "Complete within stated scope",
      execution: "Local OpenSSL service run",
      review: "Scripted assertions and artifact check",
      publication: "Selected evidence on this page",
      evidenceLevel: "E3"
    },
    question:
      "The service port answers, but the client refuses HTTPS. Is the issuer untrusted, or does the certificate identify a different hostname?",
    approach: [
      "Create a private lab authority and issue separate certificates for the expected and incorrect hostnames.",
      "Serve the incorrect certificate while trusting the lab authority and record the hostname verification failure.",
      "Serve the expected certificate without the authority file and record the trust failure.",
      "Use the expected certificate and authority together, inspect the handshake, and run a separate HTTPS retest."
    ],
    processLabel: "TLS checks",
    processHeading:
      "Separate port reachability, hostname validation, and issuer trust.",
    outcome:
      "The hostname test and issuer-trust test both failed with curl exit 60 for different reasons. The corrected service returned HTTP 200 with certificate verification result 0.",
    limitation:
      "A short-lived lab on one computer. Public certificates, browser rules, OCSP, load balancers, and production renewal are out of scope.",
    claims: [
      {
        id: "tls-faults-01",
        publicWording:
          "The certificate for the wrong name failed the hostname check, even with a trusted issuer. The right certificate failed when its issuer was not trusted.",
        evidenceRefs: ["tls-hostname-fault", "tls-trust-fault"],
        limitation: "The two states use a private lab authority and one local service.",
        verification: "lab-demonstrated"
      },
      {
        id: "tls-retest-01",
        publicWording:
          "With the right certificate and a trusted issuer, the retest returned HTTP 200 and certificate verification result 0.",
        evidenceRefs: ["tls-certificate-check", "tls-retest"],
        limitation: "The successful result covers one loopback HTTPS endpoint.",
        verification: "lab-demonstrated"
      }
    ],
    evidence: [
      {
        id: "tls-hostname-fault",
        title: "Wrong hostname",
        kind: "command",
        caption:
          "The client trusted the issuer, but the certificate did not include the name it asked for.",
        claimIds: ["tls-faults-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/tls-service-trust/hostname-fault.txt",
        sha256: "a603a0420c9139a91e26af885e589f1d7f8b204003470426aeda627e550e3041",
        excerpt:
          "curl: (60) SSL: no alternative certificate subject name matches target host name 'service.lab.test'"
      },
      {
        id: "tls-trust-fault",
        title: "Untrusted issuer",
        kind: "command",
        caption:
          "The name was right, but the client did not have the lab’s private certificate authority.",
        claimIds: ["tls-faults-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/tls-service-trust/untrusted-ca-fault.txt",
        sha256: "a7cf2e0f1e2c02353e588d337e1b9378d18957894a889a9fe7d5828c8d85d18a",
        excerpt:
          "curl: (60) SSL certificate problem: unable to get local issuer certificate"
      },
      {
        id: "tls-certificate-check",
        title: "Checking the certificate",
        kind: "result",
        caption:
          "OpenSSL shows the right name, the lab issuer, TLS 1.3, and a successful check.",
        claimIds: ["tls-retest-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/tls-service-trust/certificate-check.txt",
        sha256: "bbfbb2b603aa1b31adc12b53734845cf04f1372bb8bcc9cba75c4035dbb017dc",
        excerpt:
          "subject=CN=service.lab.test\nissuer=CN=Portfolio Lab CA\nProtocol: TLSv1.3\nVerify return code: 0 (ok)"
      },
      {
        id: "tls-retest",
        title: "HTTPS retest",
        kind: "result",
        caption:
          "A new request after the fix returns HTTP 200 and passes the certificate check.",
        claimIds: ["tls-retest-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/tls-service-trust/separate-retest.txt",
        sha256: "c3304fd69937317b597ab9235ebfb888621f8e7ab1f6b4983534b827f69af028",
        excerpt:
          "http_code=200\nremote_ip=127.0.0.1\nssl_verify_result=0"
      },
      {
        id: "tls-package",
        title: "File list",
        kind: "record",
        caption:
          "Checksums for both failures, the certificate check, the retest, and the environment record.",
        claimIds: ["tls-faults-01", "tls-retest-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/tls-service-trust/SHA256SUMS.txt",
        sha256: "a9fd8785c7594eb12bff12663b3cdb893572ce80980ad7ed5833b842e8a8f201",
        excerpt:
          "Public package\n• hostname failure\n• issuer-trust failure\n• certificate check\n• separate HTTPS retest\n• SHA-256 checksums"
      }
    ],
    visualization: {
      title: "A TLS connection has more than one gate.",
      description:
        "Port reachability stays available in both failures. The selected state shows which certificate check stops the request.",
      depth: "layered",
      nodes: [
        { id: "tcp", label: "TCP port", detail: "Server answers" },
        { id: "issuer", label: "Issuer", detail: "Signed by a trusted CA" },
        { id: "hostname", label: "Hostname", detail: "Certificate covers the name" },
        { id: "https", label: "HTTP reply", detail: "From the service" }
      ],
      states: [
        {
          id: "wrong-hostname",
          phase: "fault",
          label: "Wrong hostname",
          summary: "The client trusts the issuer, but the certificate is for another name. The request stops there.",
          artifactIds: ["tls-hostname-fault"],
          checks: { tcp: ["normal", "Open"], issuer: ["normal", "Trusted"], hostname: ["failed", "No match"], https: ["unknown", "Not reached"] }
        },
        {
          id: "untrusted-issuer",
          phase: "fault",
          label: "Untrusted issuer",
          summary: "The same curl error code for a different reason. The client does not trust the lab’s issuer.",
          artifactIds: ["tls-trust-fault"],
          checks: { tcp: ["normal", "Open"], issuer: ["failed", "Not trusted"], hostname: ["unknown", "Not reached"], https: ["unknown", "Not reached"] }
        },
        {
          id: "verified",
          phase: "fixed",
          label: "After the fix",
          summary: "The issuer is trusted, the name matches, and the service returns HTTP 200.",
          artifactIds: ["tls-certificate-check", "tls-retest"],
          checks: { tcp: ["normal", "Open"], issuer: ["normal", "Trusted"], hostname: ["normal", "Matches"], https: ["normal", "HTTP 200"] }
        }
      ]
    }
  },
  {
    number: "07",
    slug: "smb-share-access",
    title: "SMB authentication and share permissions",
    tier: "supporting",
    kind: "executed-lab",
    releaseState: "published",
    presentation: "smb",
    discipline: "IT support · SMB · Samba",
    summary:
      "An isolated Samba lab shows the difference between a wrong password and a valid user who lacks access to the share.",
    employerValue:
      "Two users can reach the same SMB service and fail for different reasons, so connectivity, authentication, and authorization must be checked separately.",
    ownership:
      "An isolated Samba service, synthetic users, a read-only share, credential and authorization failures, the intended access change, and a repeated file read.",
    environment: ["Samba 4.21", "SMB client", "Docker internal network", "ARM64"],
    status: {
      completion: "Complete within stated scope",
      execution: "Isolated Samba client and server run",
      review: "Scripted assertions and artifact check",
      publication: "Selected evidence on this page",
      evidenceLevel: "E3"
    },
    question:
      "The share is reachable, but access fails. Did authentication fail, or did a valid user reach a share they were not authorized to open?",
    approach: [
      "Create two synthetic users and one read-only support share on an internal Docker network.",
      "Record a wrong-password failure for the allowed user.",
      "Use the second user’s correct password and record the separate share authorization failure.",
      "Add only that user to the allowed share and filesystem group, reload the configuration, and repeat the file read.",
      "Confirm that an unknown user still fails authentication."
    ],
    processLabel: "Access checks",
    processHeading:
      "Test connectivity, authentication, share rules, and filesystem access in that order.",
    outcome:
      "The wrong password returned a logon failure. The valid but unauthorized user reached the SMB service and received access denied. After the group and share change, that user read the test file in two separate sessions. A separate negative test confirmed that a nonexistent account still failed session setup.",
    limitation:
      "One Samba server with a read-only test share. Windows Server, DFS, production NTFS permissions, Kerberos, and domain administration are out of scope.",
    claims: [
      {
        id: "smb-faults-01",
        publicWording:
          "The same working server gave two different errors: a logon failure for one user and access denied for the other.",
        evidenceRefs: ["smb-bad-password", "smb-access-denied"],
        limitation: "The identities and share exist only inside the isolated lab.",
        verification: "lab-demonstrated"
      },
      {
        id: "smb-retest-01",
        publicWording:
          "After the share and group change, the user who was denied read the test file in a new session. An unknown user was still refused.",
        evidenceRefs: ["smb-config", "smb-correction", "smb-retest", "smb-negative-boundary"],
        limitation: "The retest proves read access to one controlled file.",
        verification: "lab-demonstrated"
      }
    ],
    evidence: [
      {
        id: "smb-bad-password",
        title: "Wrong password",
        kind: "command",
        caption:
          "The allowed user reaches the server, but the wrong password stops the sign-in.",
        claimIds: ["smb-faults-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/smb-share-access/bad-credentials.txt",
        sha256: "8162c3f687cf467b2adeb8e197c2a06b18e8ed106525950bf3199733104e351f",
        excerpt: "session setup failed: NT_STATUS_LOGON_FAILURE"
      },
      {
        id: "smb-access-denied",
        title: "No access to the share",
        kind: "command",
        caption:
          "The second user signs in, then is refused at the share.",
        claimIds: ["smb-faults-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/smb-share-access/authorization-fault.txt",
        sha256: "0fa72b5746bf5afab2ca51ce3da2ae641e1ccb6db49370c4c0d95a5af9d94e27",
        excerpt: "tree connect failed: NT_STATUS_ACCESS_DENIED"
      },
      {
        id: "smb-config",
        title: "The corrected share",
        kind: "record",
        caption:
          "Both test users are now on the share, and the second one is in the group that owns the folder.",
        claimIds: ["smb-retest-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/smb-share-access/corrected-boundary.txt",
        sha256: "61c376268618e513e04997cc99508564699f119bc44f39197986155e2fb3d9bb",
        excerpt:
          "[support]\npath = /srv/support\nvalid users = labuser auditor\n\nauditor groups: auditor, labuser\nshare mode: 0750"
      },
      {
        id: "smb-correction",
        title: "Opening the file",
        kind: "result",
        caption:
          "The user who was refused can now list the share and read the test file.",
        claimIds: ["smb-retest-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/smb-share-access/correction.txt",
        sha256: "749ed7e92df5e58d7db7baef1624432edfa3f6af2108541e84186c5288c59d57",
        excerpt:
          "readme.txt  25 bytes\ncontrolled support share\ngetting file \\readme.txt of size 25"
      },
      {
        id: "smb-retest",
        title: "Retest in a new session",
        kind: "result",
        caption:
          "A new client session reads the same 25-byte file.",
        claimIds: ["smb-retest-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/smb-share-access/separate-retest.txt",
        sha256: "1b67c551c6ce2a9053d9696f617a0246fb8dbe5b052562c90a1aac999c0de3c0",
        excerpt:
          "controlled support share\ngetting file \\readme.txt of size 25"
      },
      {
        id: "smb-package",
        title: "File list",
        kind: "record",
        caption:
          "Checksums for both failures, the corrected share, the file reads, and the environment record.",
        claimIds: ["smb-faults-01", "smb-retest-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/smb-share-access/SHA256SUMS.txt",
        sha256: "7411e73673e0b5efbdea8fa543e767ea28ce0e777fe8caa86f9206bfc3c6ff64",
        excerpt:
          "Public package\n• credential and authorization failures\n• corrected share configuration\n• correction and separate retest\n• SHA-256 checksums"
      },
      {
        id: "smb-negative-boundary",
        title: "Unknown user still refused",
        kind: "result",
        caption:
          "An account that does not exist still cannot sign in after the change.",
        claimIds: ["smb-retest-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/smb-share-access/negative-boundary.txt",
        sha256: "8162c3f687cf467b2adeb8e197c2a06b18e8ed106525950bf3199733104e351f",
        excerpt: "session setup failed: NT_STATUS_LOGON_FAILURE"
      }
    ],
    visualization: {
      title: "Find the first gate that rejects the request.",
      description:
        "Connectivity is available in every state. The difference is whether the request stops at authentication or share authorization.",
      depth: "layered",
      nodes: [
        { id: "service", label: "SMB service", detail: "Answers the client" },
        { id: "auth", label: "Sign-in", detail: "Session setup" },
        { id: "share", label: "Share rule", detail: "List of valid users" },
        { id: "filesystem", label: "Folder", detail: "Group and mode" },
        { id: "file", label: "Test file", detail: "Read" }
      ],
      states: [
        {
          id: "bad-password",
          phase: "fault",
          label: "Bad password",
          summary: "The server answers, but the wrong password stops the sign-in.",
          artifactIds: ["smb-bad-password"],
          checks: { service: ["normal", "Answered"], auth: ["failed", "Refused"], share: ["unknown", "Not reached"], filesystem: ["unknown", "Not reached"], file: ["unknown", "Not reached"] }
        },
        {
          id: "access-denied",
          phase: "fault",
          label: "Access denied",
          summary: "The sign-in works, then the share refuses the user. The folder and the file are never reached.",
          artifactIds: ["smb-access-denied"],
          checks: { service: ["normal", "Answered"], auth: ["normal", "Signed in"], share: ["failed", "Denied"], filesystem: ["unknown", "Not reached"], file: ["unknown", "Not reached"] }
        },
        {
          id: "retest",
          phase: "fixed",
          label: "After the fix",
          summary: "I added the second user to the share and to its group. A new session reads the file.",
          artifactIds: ["smb-config", "smb-correction", "smb-retest", "smb-negative-boundary"],
          checks: { service: ["normal", "Answered"], auth: ["normal", "Signed in"], share: ["changed", "User added"], filesystem: ["changed", "Group added"], file: ["normal", "Read"] }
        }
      ]
    }
  },
  {
    number: "08",
    slug: "reverse-proxy-path",
    title: "Tracing an HTTP 502 through a reverse proxy",
    tier: "supporting",
    kind: "executed-lab",
    releaseState: "published",
    presentation: "service",
    discipline: "Systems support · HTTP · Nginx",
    summary:
      "The proxy is reachable and the backend is healthy. The error log points to one incorrect upstream port.",
    employerValue:
      "A client-facing 502 does not prove the application is down. Direct upstream health and proxy configuration must be checked separately.",
    ownership:
      "An isolated proxy and backend, an incorrect upstream port, the 502 and connection-refused log, a one-line correction, and a repeated health request.",
    environment: ["Nginx 1.29", "Python HTTP server", "Docker internal network", "ARM64"],
    status: {
      completion: "Complete within stated scope",
      execution: "Isolated proxy and backend run",
      review: "Scripted assertions and artifact check",
      publication: "Selected evidence on this page",
      evidenceLevel: "E3"
    },
    question:
      "The proxy is reachable but returns 502. Is the backend unhealthy, or is the proxy trying the wrong upstream address or port?",
    approach: [
      "Start a small backend health endpoint and confirm it returns the expected response directly.",
      "Point the proxy at a different, closed upstream port and repeat the same client request.",
      "Read the proxy configuration and error log together instead of restarting both services.",
      "Correct only the upstream port, recreate the proxy, and run two successful health requests."
    ],
    processLabel: "Service path",
    processHeading:
      "Check the backend directly before changing the proxy.",
    outcome:
      "The backend returned healthy while the proxy returned 502 and logged connection refused to port 9090. Pointing the proxy to the backend’s actual port 8081 returned HTTP 200 and the expected health response in the correction and separate retest.",
    limitation:
      "One private Docker network and one health check over HTTP. Public DNS, HTTPS, load balancing, sign-in, and live services are out of scope.",
    claims: [
      {
        id: "proxy-fault-01",
        publicWording:
          "The application passed its health check directly, while the proxy returned 502 and logged a refused connection to port 9090.",
        evidenceRefs: ["proxy-direct", "proxy-fault", "proxy-log"],
        limitation: "The failure covers one inserted upstream-port error.",
        verification: "lab-demonstrated"
      },
      {
        id: "proxy-retest-01",
        publicWording:
          "Changing the port to 8081 returned HTTP 200 and the expected health reply, twice.",
        evidenceRefs: ["proxy-config", "proxy-correction", "proxy-retest"],
        limitation: "The successful result covers one local health route.",
        verification: "lab-demonstrated"
      }
    ],
    evidence: [
      {
        id: "proxy-direct",
        title: "The application on its own",
        kind: "result",
        caption:
          "The application answers directly before anything on the proxy is changed.",
        claimIds: ["proxy-fault-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/reverse-proxy-path/direct-upstream-pass.txt",
        sha256: "814653068113c091c36cabd14cede3c2cbd41e918261395c5c3f7e7ff2b9e449",
        excerpt: "service=inventory-api status=healthy"
      },
      {
        id: "proxy-fault",
        title: "What the visitor sees",
        kind: "command",
        caption:
          "The same request through the proxy returns HTTP 502.",
        claimIds: ["proxy-fault-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/reverse-proxy-path/proxy-fault.txt",
        sha256: "60982778d992ee94fdaa2f578deea3455abf42b3b959ad47a7265e23d9d513cb",
        excerpt: "HTTP/1.1 502 Bad Gateway"
      },
      {
        id: "proxy-log",
        title: "What the proxy logged",
        kind: "result",
        caption:
          "The proxy was refused when it tried port 9090.",
        claimIds: ["proxy-fault-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/reverse-proxy-path/upstream-error.txt",
        sha256: "20be6efaeef9094e40d2cb0f2523771d7be576a9539189232ba7cf46e66bae80",
        excerpt:
          "connect() failed (111: Connection refused)\nupstream: http://[isolated-lab-address]:9090/health"
      },
      {
        id: "proxy-config",
        title: "The one-line fix",
        kind: "record",
        caption:
          "The proxy now points at 8081, the port the application really uses, instead of 9090.",
        claimIds: ["proxy-retest-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/reverse-proxy-path/corrected-config.txt",
        sha256: "7aa484a362c4839ff030dbb095024d69b91d7175e0f6400b155ec3ee5d21c95f",
        excerpt:
          "before: proxy_pass http://backend:9090/health;\nafter : proxy_pass http://backend:8081/health;"
      },
      {
        id: "proxy-correction",
        title: "After the fix",
        kind: "result",
        caption:
          "The request through the proxy now returns the application’s health reply.",
        claimIds: ["proxy-retest-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/reverse-proxy-path/correction-response.txt",
        sha256: "f46d28f58bf8d1a6b954eeb16c6fe0d62302cacb27473c75398d085b0252d46f",
        excerpt:
          "HTTP/1.1 200 OK\nservice=inventory-api status=healthy"
      },
      {
        id: "proxy-retest",
        title: "Second request",
        kind: "result",
        caption:
          "A second request gets the same reply.",
        claimIds: ["proxy-retest-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/reverse-proxy-path/separate-retest-response.txt",
        sha256: "f46d28f58bf8d1a6b954eeb16c6fe0d62302cacb27473c75398d085b0252d46f",
        excerpt:
          "HTTP/1.1 200 OK\nservice=inventory-api status=healthy"
      }
    ],
    visualization: {
      title: "Check the service path one hop at a time.",
      description:
        "The backend stays healthy while the proxy points to the wrong port. Only the upstream hop changes.",
      depth: "layered",
      nodes: [
        { id: "client", label: "Client", detail: "Health check request" },
        { id: "proxy", label: "Nginx", detail: "The proxy" },
        { id: "upstream", label: "Proxy target", detail: "Port set in the config" },
        { id: "backend", label: "Application", detail: "Listens on 8081" }
      ],
      states: [
        {
          id: "direct",
          phase: "before",
          label: "Direct check",
          summary: "I called the application directly first, without the proxy. It was healthy.",
          artifactIds: ["proxy-direct"],
          checks: { client: ["normal", "Sent"], proxy: ["unknown", "Not used"], upstream: ["unknown", "Not used"], backend: ["normal", "Healthy"] }
        },
        {
          id: "proxy-fault",
          phase: "fault",
          label: "Proxy fault",
          summary: "Through Nginx the same check returns 502. Nginx is set to port 9090, and that connection is refused.",
          artifactIds: ["proxy-fault", "proxy-log"],
          checks: { client: ["failed", "Got 502"], proxy: ["normal", "Answered"], upstream: ["failed", "9090 refused"], backend: ["unknown", "Not reached"] }
        },
        {
          id: "retest",
          phase: "fixed",
          label: "After the fix",
          summary: "With the port changed to 8081, two separate requests return HTTP 200.",
          artifactIds: ["proxy-config", "proxy-correction", "proxy-retest"],
          checks: { client: ["normal", "Got 200"], proxy: ["normal", "Answered"], upstream: ["changed", "8081"], backend: ["normal", "Healthy"] }
        }
      ]
    }
  },
  {
    number: "09",
    slug: "ssh-access-permissions",
    title: "SSH access and private-key permissions",
    tier: "supporting",
    kind: "executed-lab",
    releaseState: "published",
    presentation: "service",
    discipline: "Systems support · SSH · Linux",
    summary:
      "The SSH service is reachable, but access fails first with the wrong key and then because the correct key has an unsafe local file mode.",
    employerValue:
      "A reachable SSH port does not prove that the client can use its key or that the server accepts the requested account.",
    ownership:
      "An isolated SSH server and client, synthetic keys and accounts, two failure states, the private-key mode correction, and a repeated remote file check.",
    environment: ["OpenSSH", "Alpine Linux", "Docker internal network", "ARM64"],
    status: {
      completion: "Complete within stated scope",
      execution: "Isolated OpenSSH client and server run",
      review: "Scripted assertions and artifact check",
      publication: "Selected evidence on this page",
      evidenceLevel: "E3"
    },
    question:
      "Port 22 answers, but the session fails. Is the key unauthorized, is the client refusing to use the private key, or is the requested account outside the server rule?",
    approach: [
      "Start an OpenSSH server on an internal Docker network with one allowed synthetic account and one authorized public key.",
      "Confirm that port 22 is reachable, then try a different valid key and record the public-key denial.",
      "Use the authorized key with mode 0644 and record the client-side unsafe-permissions refusal.",
      "Copy the key into the disposable client, set mode 0600, and run a remote identity and test-file check.",
      "Repeat the successful check in a new client and confirm that an unknown account still fails."
    ],
    processLabel: "Access checks",
    processHeading:
      "Separate service reachability, local key handling, server authorization, and account boundaries.",
    outcome:
      "The wrong key reached the server and was denied. The authorized key was ignored at mode 0644, then worked at mode 0600. Two new sessions read the expected test file through the allowed account, while an unknown account remained denied.",
    limitation:
      "One isolated OpenSSH server with test keys and accounts. Production jump hosts, directory sign-in, SSH certificates, and company-wide key changes are out of scope.",
    claims: [
      {
        id: "ssh-auth-01",
        publicWording:
          "Port 22 was open, but the server refused a valid key that was not on its list.",
        evidenceRefs: ["ssh-reachable", "ssh-wrong-key"],
        limitation: "The result covers one isolated server and one unapproved lab key.",
        verification: "lab-demonstrated"
      },
      {
        id: "ssh-mode-01",
        publicWording:
          "The client ignored the right key at mode 0644, then used it once the test copy was set to 0600.",
        evidenceRefs: ["ssh-unsafe-mode", "ssh-mode-correction", "ssh-correction"],
        limitation: "The mode check uses the OpenSSH client inside one Alpine container.",
        verification: "lab-demonstrated"
      },
      {
        id: "ssh-boundary-01",
        publicWording:
          "The allowed account read the test file in two sessions, and an unknown account was still refused.",
        evidenceRefs: ["ssh-correction", "ssh-retest", "ssh-negative"],
        limitation: "The boundary proves command access to one synthetic account and file.",
        verification: "lab-demonstrated"
      }
    ],
    evidence: [
      {
        id: "ssh-reachable",
        title: "Port 22 answers",
        kind: "result",
        caption:
          "The client reaches the server on TCP 22 before any sign-in is tried.",
        claimIds: ["ssh-auth-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/ssh-access-permissions/service-reachable.txt",
        sha256: "461626debdd783336e36bb40f72eabad11eed0266418998902cf99e04e8959ca",
        excerpt: "ssh-server:22 reachable"
      },
      {
        id: "ssh-wrong-key",
        title: "Wrong key refused",
        kind: "command",
        caption:
          "The key is valid, but it is not on the server’s list, so the sign-in is refused.",
        claimIds: ["ssh-auth-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/ssh-access-permissions/wrong-key.txt",
        sha256: "afc2525fcd487d08c6669822a7661c833b31860daecff22c1c3c81dcb81926b2",
        excerpt: "labops@ssh-server: Permission denied (publickey)."
      },
      {
        id: "ssh-unsafe-mode",
        title: "Right key ignored",
        kind: "command",
        caption:
          "The SSH client will not use the right key while other users on the computer can read the file.",
        claimIds: ["ssh-mode-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/ssh-access-permissions/unsafe-key-mode.txt",
        sha256: "c81eb13aee0985e31d915d68d2ea5721696e548c4cd7e8184914873b89426cdb",
        excerpt:
          "WARNING: UNPROTECTED PRIVATE KEY FILE!\nPermissions 0644 for 'lab_key' are too open.\nThis private key will be ignored."
      },
      {
        id: "ssh-mode-correction",
        title: "Fixing the file mode",
        kind: "record",
        caption:
          "Only the test copy of the key changes, from mode 0644 to 0600.",
        claimIds: ["ssh-mode-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/ssh-access-permissions/key-mode-correction.txt",
        sha256: "a844e7206b80a1ed23f6c854f4be981caa4495fa5772631e29833856fb852701",
        excerpt: "before=0644\nafter=0600"
      },
      {
        id: "ssh-correction",
        title: "Signed in",
        kind: "result",
        caption:
          "After the change, the server returns the account name, its ARM64 architecture, and the test file.",
        claimIds: ["ssh-mode-01", "ssh-boundary-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/ssh-access-permissions/correction.txt",
        sha256: "a422d9c503b35ee648d49d6e8458faaa4febf853e48871179e884ea0746a22b7",
        excerpt:
          "user=labops\narch=aarch64\nsentinel=controlled remote support access"
      },
      {
        id: "ssh-retest",
        title: "Retest from a new client",
        kind: "result",
        caption:
          "A second client signs in and reads the same file.",
        claimIds: ["ssh-boundary-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/ssh-access-permissions/separate-retest.txt",
        sha256: "8cb15357f50b793be68e0b04a2623f1c10bc228624f14b2e5f699bbfd6482e49",
        excerpt:
          "retest-user=labops\nretest-sentinel=controlled remote support access"
      },
      {
        id: "ssh-negative",
        title: "Unknown account still refused",
        kind: "result",
        caption:
          "The working key does not open an account that the server does not allow.",
        claimIds: ["ssh-boundary-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/ssh-access-permissions/negative-boundary.txt",
        sha256: "a579fea989e97584b44da6bc9808219da6b03dee0c632f30a3658d5a8ebff82f",
        excerpt: "unknown@ssh-server: Permission denied (publickey)."
      },
      {
        id: "ssh-package",
        title: "File list",
        kind: "record",
        caption:
          "Checksums for the port check, both failures, the file mode change, the working sessions, and the refused account.",
        claimIds: ["ssh-auth-01", "ssh-mode-01", "ssh-boundary-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/ssh-access-permissions/SHA256SUMS.txt",
        sha256: "8a5c1160ad4cab83e4100f97bec5bb6fc8b06d384c7b474a8a5013425323969d",
        excerpt:
          "Public package\n• service reachability\n• key and permission failures\n• correction and new-client retest\n• negative account boundary\n• SHA-256 checksums"
      }
    ],
    visualization: {
      title: "Find where the SSH request stops.",
      description:
        "The service remains reachable. The selected state shows whether the request stops at key authorization, local key handling, or the remote session.",
      depth: "layered",
      nodes: [
        { id: "service", label: "Port 22", detail: "SSH service" },
        { id: "key-mode", label: "Key file mode", detail: "Checked by the client" },
        { id: "key-match", label: "Key", detail: "Checked by the server" },
        { id: "account", label: "Account", detail: "Allowed to sign in" },
        { id: "command", label: "Remote command", detail: "Read a test file" }
      ],
      states: [
        {
          id: "wrong-key",
          phase: "fault",
          label: "Different key",
          summary: "Port 22 answers, but the server refuses this key.",
          artifactIds: ["ssh-reachable", "ssh-wrong-key"],
          checks: { service: ["normal", "Reachable"], "key-mode": ["normal", "No warning"], "key-match": ["failed", "Refused"], account: ["unknown", "Not reached"], command: ["unknown", "Not reached"] }
        },
        {
          id: "unsafe-mode",
          phase: "fault",
          label: "Unsafe key mode",
          summary: "The client ignores the right key, because mode 0644 lets other users read the file.",
          artifactIds: ["ssh-unsafe-mode", "ssh-mode-correction"],
          checks: { service: ["normal", "Reachable"], "key-mode": ["failed", "0644"], "key-match": ["unknown", "Not offered"], account: ["unknown", "Not reached"], command: ["unknown", "Not reached"] }
        },
        {
          id: "retest",
          phase: "fixed",
          label: "After the fix",
          summary: "With mode 0600 the allowed account signs in and reads the file. An unknown account is still refused.",
          artifactIds: ["ssh-mode-correction", "ssh-correction", "ssh-retest", "ssh-negative"],
          checks: { service: ["normal", "Reachable"], "key-mode": ["changed", "0600"], "key-match": ["normal", "Accepted"], account: ["normal", "Allowed"], command: ["normal", "File read"] }
        }
      ]
    }
  },
  {
    number: "10",
    slug: "endpoint-deployment-rollback",
    title: "Endpoint application deployment and rollback",
    tier: "supporting",
    kind: "executed-lab",
    releaseState: "published",
    presentation: "deployment",
    discipline: "IT support · Application deployment · POSIX shell",
    summary:
      "A deliberately faulty release passes its package checks, fails its health test, rolls back to the last working version, and is replaced by a corrected release.",
    employerValue:
      "A package can pass its file checks and still leave the application unusable. The lab verifies the active version, application health, rollback, and two named data files separately.",
    ownership:
      "Versioned releases, the deployment wrapper, an inserted failure, rollback, new-process retests, and the public evidence package.",
    environment: ["macOS ARM64", "POSIX shell", "Versioned tar packages", "Disposable endpoint root"],
    status: {
      completion: "Complete within stated scope",
      execution: "Local disposable-endpoint run",
      review: "Scripted assertions and artifact review",
      publication: "Selected evidence on this page",
      evidenceLevel: "E3"
    },
    question:
      "A release passes its package checks but the application is unhealthy after activation. Can the endpoint restore the last healthy version without changing the named configuration and user-state files?",
    approach: [
      "Create a healthy 1.0.0 baseline and record the active version, health output, configuration hash, and synthetic user-state hash.",
      "Activate 2.0.0 after its SHA-256 and declared version match, then let its deliberately incompatible health check fail.",
      "Restore the previous release pointer and run a separate health check against 1.0.0.",
      "Deploy corrected 2.0.1, retest it in a new shell process, and repeat the deployment to confirm that an already-compliant endpoint makes no activation change.",
      "Compare the two named data-file hashes after failure, correction, and rerun, then validate the public evidence manifest."
    ],
    processLabel: "Deployment sequence",
    processHeading:
      "Verify the package, activate it, test health, and prove the rollback.",
    evidenceHeading:
      "The failed activation, restored baseline, corrected release, and data boundary.",
    evidenceDescription:
      "Captured output from the retained lab run, including the failed activation, rollback retest, corrected release, separate-process retest, and data checks.",
    outcome:
      "Release 2.0.0 passed its package checks, failed health with a missing configuration key, and returned to healthy 1.0.0. Corrected 2.0.1 passed during deployment and in a separate process. A later rerun made no activation change. The two named data-file hashes did not change.",
    limitation:
      "One Mac with a test application packed as tar files. Windows installers, Intune, Configuration Manager, MDM, package signing, staged rollouts, and interrupted installs are out of scope. The data check covers the two files named above.",
    claims: [
      {
        id: "deployment-rollback-01",
        publicWording:
          "Version 2.0.0 passed its checksum and version checks, failed its health check, and was replaced by a healthy 1.0.0.",
        evidenceRefs: ["deployment-failure", "deployment-rollback-retest", "deployment-manifest"],
        limitation:
          "The failed release remains staged but inactive, and the test covers one controlled incompatibility.",
        verification: "lab-demonstrated"
      },
      {
        id: "deployment-correction-01",
        publicWording:
          "The corrected 2.0.1 passed when it was installed and again in a new shell. Running the installer again changed nothing.",
        evidenceRefs: [
          "deployment-correction",
          "deployment-separate-retest",
          "deployment-idempotent",
          "deployment-manifest"
        ],
        limitation: "The result applies to one local synthetic application.",
        verification: "lab-demonstrated"
      },
      {
        id: "deployment-data-01",
        publicWording:
          "The settings file and the test user data were the same after the failure, the fix, and the rerun.",
        evidenceRefs: ["deployment-data-boundary", "deployment-manifest"],
        limitation: "The check covers two named files outside the managed release directory.",
        verification: "lab-demonstrated"
      }
    ],
    evidence: [
      {
        id: "deployment-failure",
        title: "The failed release",
        kind: "command",
        caption:
          "The checksum and version are right, so 2.0.0 goes in. Its health check then reports a missing setting, and 1.0.0 is restored.",
        claimIds: ["deployment-rollback-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/endpoint-deployment-rollback/controlled-failure.txt",
        sha256: "08297c4e8a87d1ac38634f49ce8c014780bc188c5e083b18f88de9544779d48d",
        excerpt:
          "declared_version=2.0.0\naction=activate\nhealth_error=missing_api_url\nhealth_exit=42\nrollback_action=restore\nrollback_version=1.0.0\nstatus=healthy\nresult=health-check-failed"
      },
      {
        id: "deployment-rollback-retest",
        title: "Back on 1.0.0",
        kind: "result",
        caption:
          "A separate check confirms that 1.0.0 is active and healthy again.",
        claimIds: ["deployment-rollback-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/endpoint-deployment-rollback/rollback-retest.txt",
        sha256: "4ff0050e19c6e606b442c0d13a536d1b170c74a6451f44140bd23f356114b52b",
        excerpt:
          "installed_version=1.0.0\nconfig_key=server_url\nstate=available\nstatus=healthy"
      },
      {
        id: "deployment-correction",
        title: "The corrected release",
        kind: "result",
        caption:
          "Version 2.0.1 reads the settings already on the machine and passes its health check.",
        claimIds: ["deployment-correction-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/endpoint-deployment-rollback/correction.txt",
        sha256: "c4dddf138abb4a6673e0c6c70ee593044bd914d8b974be31780f9137383f2038",
        excerpt:
          "declared_version=2.0.1\naction=activate\nstatus=healthy\nhealth_exit=0\nresult=deployed\ninstalled_after=2.0.1"
      },
      {
        id: "deployment-separate-retest",
        title: "Retest in a new shell",
        kind: "result",
        caption:
          "A new shell finds 2.0.1 active and healthy, with its settings and data in place.",
        claimIds: ["deployment-correction-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/endpoint-deployment-rollback/separate-retest.txt",
        sha256: "0cc1408e1eab8d872aa435529b03eea2ad86a0a411c81b2ced9d055f95fdd26a",
        excerpt:
          "retest_version=2.0.1\nconfig_key=server_url\nstate=available\nstatus=healthy"
      },
      {
        id: "deployment-idempotent",
        title: "Running it again",
        kind: "result",
        caption:
          "The installer sees that 2.0.1 is already healthy and makes no change.",
        claimIds: ["deployment-correction-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/endpoint-deployment-rollback/idempotent-rerun.txt",
        sha256: "3a3e1f22e4780a7aef02af5eda1d0fde2e2362c8a61fd89a826bc9b11e841eea",
        excerpt:
          "installed_before=2.0.1\nstatus=healthy\naction=none\nreason=already-compliant\ninstalled_after=2.0.1"
      },
      {
        id: "deployment-data-boundary",
        title: "Settings and data check",
        kind: "record",
        caption:
          "Both files have the same checksums before and after the failed release, the fix, and the rerun.",
        claimIds: ["deployment-data-01"],
        privacyClass: "public-sanitized",
        origin: "captured",
        proofValue: "execution",
        download: "/work-assets/evidence/endpoint-deployment-rollback/data-boundary.txt",
        sha256: "71421a5ab55be1040601bab80e790037e0412d10184812f80e00f505ddcd5f3a",
        excerpt:
          "managed_boundary=releases/\nconfiguration_boundary=config/endpoint.conf\nuser_state_boundary=user-data/user-state.txt\nconfiguration_result=unchanged\nuser_state_result=unchanged"
      },
      {
        id: "deployment-manifest",
        title: "File list",
        kind: "record",
        caption:
          "Checksums for every run on this page, the environment record, and the limits.",
        claimIds: ["deployment-rollback-01", "deployment-correction-01", "deployment-data-01"],
        privacyClass: "public-sanitized",
        origin: "derived",
        proofValue: "execution",
        download: "/work-assets/evidence/endpoint-deployment-rollback/SHA256SUMS.txt",
        sha256: "1d013a8dbe230f52b3ac596422fd0d34241266c92649933f3c5ffc6afd2a2107",
        excerpt:
          "Public package\n• baseline and controlled failure\n• rollback and correction retests\n• already-compliant rerun\n• named data boundary\n• environment, scope, and SHA-256 checksums"
      }
    ],
    visualization: {
      title: "Follow the release before and after activation.",
      description:
        "Package validation, application health, the active version, and the two checked data files are separate checks. Choose a state to see where the release stops.",
      depth: "layered",
      nodes: [
        { id: "package", label: "Package", detail: "Checksum and version" },
        { id: "activation", label: "Switch", detail: "Makes a version active" },
        { id: "health", label: "Health check", detail: "Needs one setting" },
        { id: "active", label: "Active version", detail: "What is running" },
        { id: "data", label: "Two data files", detail: "Settings and test data" }
      ],
      states: [
        {
          id: "baseline",
          phase: "before",
          label: "Baseline",
          summary: "Version 1.0.0 of a small test app is installed and healthy.",
          artifactIds: ["deployment-data-boundary"],
          checks: { package: ["unknown", "Not recorded"], activation: ["unknown", "Not recorded"], health: ["normal", "Healthy"], active: ["normal", "1.0.0"], data: ["normal", "Recorded"] }
        },
        {
          id: "failed-release",
          phase: "fault",
          label: "Failed release",
          summary: "Version 2.0.0 passes its checksum and installs, but its health check cannot find a setting it needs.",
          artifactIds: ["deployment-failure"],
          checks: { package: ["normal", "Verified"], activation: ["normal", "Done"], health: ["failed", "Failed"], active: ["failed", "2.0.0"], data: ["normal", "Unchanged"] }
        },
        {
          id: "rollback",
          phase: "fixed",
          label: "Rolled back",
          summary: "Version 1.0.0 is active again and healthy. The failed 2.0.0 stays on the disk, inactive.",
          artifactIds: ["deployment-failure", "deployment-rollback-retest"],
          checks: { package: ["unknown", "Not recorded"], activation: ["changed", "Restored"], health: ["normal", "Healthy"], active: ["normal", "1.0.0"], data: ["normal", "Unchanged"] }
        },
        {
          id: "corrected",
          phase: "fixed",
          label: "After the fix",
          summary: "Version 2.0.1 is healthy in a new shell, and running the installer again changes nothing.",
          artifactIds: [
            "deployment-correction",
            "deployment-separate-retest",
            "deployment-idempotent",
            "deployment-data-boundary"
          ],
          checks: { package: ["normal", "Verified"], activation: ["changed", "Done"], health: ["normal", "Healthy"], active: ["normal", "2.0.1"], data: ["normal", "Unchanged"] }
        }
      ]
    }
  }
];

export const publicProjects = projects.filter((project) => project.releaseState === "published");
export const withheldProjects = projects.filter((project) => project.releaseState === "withheld");
export const selectedProjects = publicProjects.filter((project) => project.tier !== "archived");
export const flagshipProjects = publicProjects.filter((project) => project.tier === "flagship");
export const supportingProjects = publicProjects.filter((project) => project.tier === "supporting");
export const technicalNotes = publicProjects.filter((project) => project.tier === "technical-note");
