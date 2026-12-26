// The deciding output for each recorded state on a lab page. Every line is
// copied word for word from the published file it names, and the build check
// compares the two. When only a piece of a long line fits, it is given as
// { part } and the page shows an ellipsis around it.

export type BenchLine = string | { part: string };
export type BenchSource = { file: string; lines: BenchLine[] };

const root = "/work-assets/evidence";
const windows = `${root}/windows-native-v6/payload/scenarios`;
const acl = `${root}/network-access-control/packet-tracer/cli-transcript.md`;
const dhcp = `${root}/dhcp-native-v10/scenarios`;
const packets = `${root}/packet-native-v11/cases`;
const inventory = `${root}/network-inventory-v5`;

export const bench: Record<string, Record<string, BenchSource[]>> = {
  "windows-endpoint-readiness": {
    "dns-fault": [{ file: `${windows}/dns-only/failure/transcript.txt`, lines: ["TcpTestSucceeded         : True", "assessment_fault_domain=DNSOnly"] }],
    "wrong-network": [{ file: `${windows}/wrong-static-network/failure/transcript.txt`, lines: ["TcpTestSucceeded         : False", "assessment_fault_domain=NetworkPath"] }],
    retest: [{ file: `${windows}/wrong-static-network/rollback/transcript.txt`, lines: ["service.example.test A    0   Answer  192.0.2.10", "assessment_fault_domain=Healthy"] }]
  },
  "network-access-control": {
    baseline: [{ file: acl, lines: ["Inbound  access list is USERS_IN"] }],
    "inserted-fault": [{ file: acl, lines: ["deny tcp 10.20.10.0 0.0.0.255 host 10.20.30.80 eq 443 (12 match(es))"] }],
    correction: [{ file: acl, lines: ["permit tcp 10.20.10.0 0.0.0.255 host 10.20.30.80 eq 443 (6 match(es))"] }]
  },
  "dhcp-failure-isolation": {
    "no-offer": [{ file: `${dhcp}/no-offer.json`, lines: ['"type": "no_offer"', '"offer": false,'] }],
    "wrong-options": [{ file: `${dhcp}/incorrect-options.json`, lines: ['"expected": "198.51.100.1",', '"observed": "198.51.100.254"'] }],
    "two-servers": [{ file: `${dhcp}/competing-server.json`, lines: ['"type": "competing_offers"', '"server_identifier": "198.51.100.3",'] }],
    retest: [{ file: `${dhcp}/clean-repeat.json`, lines: ['"finding_types": [],', '"offer": true,'] }]
  },
  "packet-triage-library": {
    dns: [{ file: `${packets}/dns-failure/validation.json`, lines: ['"hostname": "missing.lab.example",', '"rcode": 3,'] }],
    tcp: [{ file: `${packets}/tcp-reset-retransmission/validation.json`, lines: ['"reset_frames": 1,', '"target": "198.51.100.12:9999"'] }],
    arp: [{ file: `${packets}/arp-duplicate-ip/validation.json`, lines: ['"distinct_owners": 2,', '"ipv4": "198.51.100.11",'] }],
    mtu: [{ file: `${packets}/icmp-path-mtu/validation.json`, lines: ['"icmp_type": 3,', '"next_hop_mtu": 1200,'] }],
    retest: [
      { file: `${packets}/dns-failure/validation.json`, lines: ['"rcode": 0,'] },
      { file: `${packets}/tcp-reset-retransmission/validation.json`, lines: ['"reset_frames": 0,'] },
      { file: `${packets}/arp-duplicate-ip/validation.json`, lines: ['"distinct_owners": 1,'] },
      { file: `${packets}/icmp-path-mtu/validation.json`, lines: ['"identical_df_payload_delivered": true,'] }
    ]
  },
  "network-inventory-drift": {
    baseline: [{ file: `${inventory}/baseline/drift.json`, lines: ['"drift": [],'] }],
    differences: [{ file: `${inventory}/failure/drift.json`, lines: ['"type": "changed_ip"', '"type": "missing_device"', '"type": "new_device"', '"type": "uncertain_observation"'] }],
    retest: [{ file: `${inventory}/correction/drift.json`, lines: ['"drift": [],'] }]
  },
  "tls-service-trust": {
    "wrong-hostname": [{ file: `${root}/tls-service-trust/hostname-fault.txt`, lines: ["curl: (60) SSL: no alternative certificate subject name matches target host name 'service.lab.test'"] }],
    "untrusted-issuer": [{ file: `${root}/tls-service-trust/untrusted-ca-fault.txt`, lines: ["curl: (60) SSL certificate problem: unable to get local issuer certificate"] }],
    verified: [{ file: `${root}/tls-service-trust/separate-retest.txt`, lines: ["http_code=200", "ssl_verify_result=0"] }]
  },
  "smb-share-access": {
    "bad-password": [{ file: `${root}/smb-share-access/bad-credentials.txt`, lines: ["session setup failed: NT_STATUS_LOGON_FAILURE"] }],
    "access-denied": [{ file: `${root}/smb-share-access/authorization-fault.txt`, lines: ["tree connect failed: NT_STATUS_ACCESS_DENIED"] }],
    retest: [{ file: `${root}/smb-share-access/separate-retest.txt`, lines: [{ part: "getting file \\readme.txt of size 25" }] }]
  },
  "reverse-proxy-path": {
    direct: [{ file: `${root}/reverse-proxy-path/direct-upstream-pass.txt`, lines: ["service=inventory-api status=healthy"] }],
    "proxy-fault": [{ file: `${root}/reverse-proxy-path/upstream-error.txt`, lines: [{ part: "connect() failed (111: Connection refused) while connecting to upstream" }, { part: 'upstream: "http://[isolated-lab-address]:9090/health"' }] }],
    retest: [{ file: `${root}/reverse-proxy-path/separate-retest-response.txt`, lines: ["HTTP/1.1 200 OK", "service=inventory-api status=healthy"] }]
  },
  "ssh-access-permissions": {
    "wrong-key": [{ file: `${root}/ssh-access-permissions/wrong-key.txt`, lines: ["labops@ssh-server: Permission denied (publickey)."] }],
    "unsafe-mode": [{ file: `${root}/ssh-access-permissions/unsafe-key-mode.txt`, lines: ["Permissions 0644 for 'lab_key' are too open.", "This private key will be ignored."] }],
    retest: [{ file: `${root}/ssh-access-permissions/key-mode-correction.txt`, lines: ["before=0644", "after=0600"] }]
  },
  "endpoint-deployment-rollback": {
    baseline: [{ file: `${root}/endpoint-deployment-rollback/baseline.txt`, lines: ["installed_version=1.0.0", "status=healthy"] }],
    "failed-release": [{ file: `${root}/endpoint-deployment-rollback/controlled-failure.txt`, lines: ["health_error=missing_api_url", "health_exit=42"] }],
    rollback: [{ file: `${root}/endpoint-deployment-rollback/rollback-retest.txt`, lines: ["installed_version=1.0.0", "status=healthy"] }],
    corrected: [{ file: `${root}/endpoint-deployment-rollback/separate-retest.txt`, lines: ["retest_version=2.0.1", "status=healthy"] }]
  }
};
