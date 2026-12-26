// The deciding output for each recorded state on a lab page. Every line is
// copied word for word from the published file it names, and the build check
// compares the two. When only a piece of a long line fits, it is given as
// { part } and the page shows an ellipsis around it.

export type BenchLine = string | { part: string };
export type BenchSource = {
  file: string;
  /** What the record is, in words, for its link. */
  name: string;
  lines: BenchLine[];
};

const root = "/work-assets/evidence";
const windows = `${root}/windows-native-v6/payload/scenarios`;
const cisco = `${root}/network-access-control/packet-tracer`;
const dhcp = `${root}/dhcp-native-v10/scenarios`;
const packets = `${root}/packet-native-v11/cases`;
const inventory = `${root}/network-inventory-v5`;
const tls = `${root}/tls-service-trust`;
const smb = `${root}/smb-share-access`;
const proxy = `${root}/reverse-proxy-path`;
const ssh = `${root}/ssh-access-permissions`;
const release = `${root}/endpoint-deployment-rollback`;

const transcript = { file: `${cisco}/cli-transcript.md`, name: "Router transcript" };
const ciscoResults = { file: `${cisco}/evidence-record.json`, name: "Packet Tracer results" };

export const bench: Record<string, Record<string, BenchSource[]>> = {
  "windows-endpoint-readiness": {
    "dns-fault": [
      { file: `${windows}/dns-only/failure/transcript.txt`, name: "DNS fault transcript", lines: ["TcpTestSucceeded         : True", "assessment_fault_domain=DNSOnly"] }
    ],
    "wrong-network": [
      { file: `${windows}/wrong-static-network/failure/transcript.txt`, name: "Wrong network transcript", lines: ["TcpTestSucceeded         : False", "assessment_fault_domain=NetworkPath"] }
    ],
    retest: [
      { file: `${windows}/dns-only/post-correction/transcript.txt`, name: "DNS retest transcript", lines: ["service.example.test A    0   Answer  192.0.2.10"] },
      { file: `${windows}/wrong-static-network/rollback/transcript.txt`, name: "Network retest transcript", lines: ["assessment_fault_domain=Healthy"] }
    ]
  },
  "network-access-control": {
    baseline: [{ ...ciscoResults, lines: ['"state": "baseline",', '"observed": "HTTPS page returned",'] }],
    "inserted-fault": [{ ...transcript, lines: ["deny tcp 10.20.10.0 0.0.0.255 host 10.20.30.80 eq 443 (12 match(es))"] }],
    correction: [
      { ...transcript, lines: ["permit tcp 10.20.10.0 0.0.0.255 host 10.20.30.80 eq 443 (6 match(es))"] },
      { ...ciscoResults, lines: ['"observed": "HTTPS page returned; permit rule recorded 6 matches",'] }
    ]
  },
  "dhcp-failure-isolation": {
    "no-offer": [{ file: `${dhcp}/no-offer.json`, name: "No offer capture", lines: ['"type": "no_offer"', '"offer": false,'] }],
    "wrong-options": [{ file: `${dhcp}/incorrect-options.json`, name: "Wrong options capture", lines: ['"expected": "198.51.100.1",', '"observed": "198.51.100.254"'] }],
    "two-servers": [
      {
        file: `${dhcp}/competing-server.json`,
        name: "Two servers capture",
        lines: ['"type": "competing_offers"', '"server_identifier": "198.51.100.3",', '"selected_server": "198.51.100.2",', '"ack": true,']
      }
    ],
    retest: [{ file: `${dhcp}/clean-repeat.json`, name: "Retest capture", lines: ['"finding_types": [],', '"ack": true,'] }]
  },
  "packet-triage-library": {
    dns: [{ file: `${packets}/dns-failure/validation.json`, name: "DNS results", lines: ['"hostname": "missing.lab.example",', '"rcode": 3,'] }],
    tcp: [{ file: `${packets}/tcp-reset-retransmission/validation.json`, name: "TCP results", lines: ['"reset_frames": 1,', '"target": "198.51.100.12:9999"'] }],
    arp: [{ file: `${packets}/arp-duplicate-ip/validation.json`, name: "ARP results", lines: ['"distinct_owners": 2,', '"c2:cf:25:df:27:a2"', '"4e:be:f3:ab:66:16"'] }],
    mtu: [{ file: `${packets}/icmp-path-mtu/validation.json`, name: "MTU results", lines: ['"icmp_type": 3,', '"icmp_code": 4,', '"next_hop_mtu": 1200,'] }],
    retest: [
      { file: `${packets}/dns-failure/validation.json`, name: "DNS retest", lines: ['"rcode": 0,'] },
      { file: `${packets}/tcp-reset-retransmission/validation.json`, name: "TCP retest", lines: ['"reset_frames": 0,'] },
      { file: `${packets}/arp-duplicate-ip/validation.json`, name: "ARP retest", lines: ['"distinct_owners": 1,'] },
      { file: `${packets}/icmp-path-mtu/validation.json`, name: "MTU retest", lines: ['"identical_df_payload_delivered": true,'] }
    ]
  },
  "network-inventory-drift": {
    baseline: [{ file: `${inventory}/baseline/drift.json`, name: "Baseline comparison", lines: ['"drift": [],'] }],
    differences: [
      {
        file: `${inventory}/failure/drift.json`,
        name: "Comparison with the changes",
        lines: ['"type": "changed_ip"', '"type": "missing_device"', '"type": "new_device"', '"type": "uncertain_observation"']
      }
    ],
    retest: [{ file: `${inventory}/correction/drift.json`, name: "Retest comparison", lines: ['"drift": [],'] }]
  },
  "tls-service-trust": {
    "wrong-hostname": [
      { file: `${tls}/hostname-fault.txt`, name: "Hostname error", lines: ["curl: (60) SSL: no alternative certificate subject name matches target host name 'service.lab.test'"] }
    ],
    "untrusted-issuer": [{ file: `${tls}/untrusted-ca-fault.txt`, name: "Issuer error", lines: ["curl: (60) SSL certificate problem: unable to get local issuer certificate"] }],
    verified: [
      { file: `${tls}/separate-retest.txt`, name: "HTTPS retest", lines: ["http_code=200", "ssl_verify_result=0"] },
      { file: `${tls}/certificate-check.txt`, name: "Certificate check", lines: ["subject=CN=service.lab.test", "issuer=CN=Portfolio Lab CA"] }
    ]
  },
  "smb-share-access": {
    "bad-password": [{ file: `${smb}/bad-credentials.txt`, name: "Sign-in error", lines: ["session setup failed: NT_STATUS_LOGON_FAILURE"] }],
    "access-denied": [{ file: `${smb}/authorization-fault.txt`, name: "Share error", lines: ["tree connect failed: NT_STATUS_ACCESS_DENIED"] }],
    retest: [
      { file: `${smb}/corrected-boundary.txt`, name: "Share and group settings", lines: ["valid users = labuser auditor"] },
      { file: `${smb}/separate-retest.txt`, name: "File retest", lines: [{ part: "getting file \\readme.txt of size 25" }] }
    ]
  },
  "reverse-proxy-path": {
    direct: [{ file: `${proxy}/direct-upstream-pass.txt`, name: "Direct check", lines: ["service=inventory-api status=healthy"] }],
    "proxy-fault": [
      { file: `${proxy}/proxy-fault.txt`, name: "502 response", lines: ["HTTP/1.1 502 Bad Gateway"] },
      { file: `${proxy}/upstream-error.txt`, name: "Nginx error log", lines: [{ part: "connect() failed (111: Connection refused) while connecting to upstream" }] },
      { file: `${proxy}/broken-config.txt`, name: "Port 9090 config", lines: ["proxy_pass http://backend:9090/health;"] }
    ],
    retest: [
      { file: `${proxy}/separate-retest-response.txt`, name: "200 response", lines: ["HTTP/1.1 200 OK", "service=inventory-api status=healthy"] },
      { file: `${proxy}/corrected-config.txt`, name: "Port 8081 config", lines: ["proxy_pass http://backend:8081/health;"] }
    ]
  },
  "ssh-access-permissions": {
    "wrong-key": [{ file: `${ssh}/wrong-key.txt`, name: "Server refusal", lines: ["labops@ssh-server: Permission denied (publickey)."] }],
    "unsafe-mode": [{ file: `${ssh}/unsafe-key-mode.txt`, name: "Client warning", lines: ["Permissions 0644 for 'lab_key' are too open.", "This private key will be ignored."] }],
    retest: [
      { file: `${ssh}/key-mode-correction.txt`, name: "File mode change", lines: ["after=0600"] },
      { file: `${ssh}/separate-retest.txt`, name: "File read retest", lines: ["retest-user=labops", "retest-sentinel=controlled remote support access"] },
      { file: `${ssh}/negative-boundary.txt`, name: "Unknown account", lines: ["unknown@ssh-server: Permission denied (publickey)."] }
    ]
  },
  "endpoint-deployment-rollback": {
    baseline: [{ file: `${release}/baseline.txt`, name: "Baseline check", lines: ["installed_version=1.0.0", "status=healthy"] }],
    "failed-release": [{ file: `${release}/controlled-failure.txt`, name: "Failed release log", lines: ["activated_version=2.0.0", "health_error=missing_api_url", "health_exit=42"] }],
    rollback: [
      { file: `${release}/rollback-retest.txt`, name: "Rollback check", lines: ["installed_version=1.0.0", "status=healthy"] },
      { file: `${release}/scope-and-limitations.txt`, name: "Scope of the lab", lines: [{ part: "the failed release remains staged but inactive" }] }
    ],
    corrected: [
      { file: `${release}/separate-retest.txt`, name: "New shell check", lines: ["retest_version=2.0.1", "status=healthy"] },
      { file: `${release}/idempotent-rerun.txt`, name: "Second run", lines: ["action=none", "reason=already-compliant"] }
    ]
  }
};
