// Reads the published records and works out what each checkpoint of each lab
// state should say. It does not look at the page data, so the build check can
// compare the two. The rules follow what each record can show: a check that a
// record never reached, never ran, or never wrote down must say so.

const ok = (says) => ["normal", says];
const bad = (says) => ["failed", says];
const changed = (says) => ["changed", says];
const none = (says) => ["unknown", says];
const root = "work-assets/evidence";

/** `read` returns the text of a published file. */
export function labResults(read) {
  const text = (path) => read(`${root}/${path}`);
  const json = (path) => JSON.parse(text(path));
  const same = (results) => {
    if (new Set(results.map((item) => JSON.stringify(item))).size !== 1) throw new Error("Records for one state disagree.");
    return results[0];
  };
  const value = (record, key) => record.match(new RegExp(`^${key}=(.*)$`, "m"))?.[1];

  const windows = (path) => {
    const record = text(`windows-native-v6/payload/scenarios/${path}/transcript.txt`);
    const attempts = [...record.matchAll(/^collection_attempt_record=(.*)$/gm)].map((match) => JSON.parse(match[1]));
    const address = record.match(/^IPv4Address\s+: \{(.*)\}/m)?.[1] ?? "";
    const up = /^Status\s+: Up\r?$/m.test(record);
    const gateway = attempts.at(-1).ipControls.find((item) => item.target === "192.0.2.1").passed;
    const lookup = /^service\.example\.test\s+A\s.*192\.0\.2\.10\r?$/m.test(record);
    const port = /^TcpTestSucceeded\s+: True\r?$/m.test(record);
    return {
      adapter: !up ? bad("Down") : address.startsWith("192.0.2.") ? ok("Up") : changed("Wrong subnet"),
      gateway: gateway ? ok("Replied") : bad("No reply"),
      dns: lookup ? ok("Resolved") : bad("No answer"),
      tcp: port ? ok("Answered") : bad("Failed")
    };
  };

  const cisco = (state, model) => {
    const checks = json("network-access-control/packet-tracer/evidence-record.json").checks;
    const https = checks.find((item) => item.state === state && item.policy_id === "ACL-REQ-001").observed;
    const loaded = https.startsWith("HTTPS page returned");
    const results = new Map(json(`network-access-control/batfish/${model}-evaluation.json`).results.map((item) => [item.test_id, item.observed]));
    if (loaded !== (results.get("ACL-REQ-001") === "DELIVERED_TO_SUBNET")) throw new Error("Model and simulator disagree.");
    return {
      users: ok("Sent"),
      acl: !loaded ? bad("Denied") : /permit rule recorded/.test(https) ? changed("Permitted") : ok("Permitted"),
      server: loaded ? ok("Page loaded") : none("Not reached"),
      guest: results.get("ACL-PRO-004") === "DENIED_IN" ? ok("Denied") : bad("Allowed")
    };
  };

  const dhcp = (path) => {
    const record = json(`dhcp-native-v10/scenarios/${path}.json`);
    const { dora_state: seen, events, client_selection: choice } = record.transactions[0];
    const right = (event) => event.router === "198.51.100.1" && event.dns.join() === "198.51.100.10";
    const offers = events.filter((event) => event.message_type === "OFFER");
    const ack = events.find((event) => event.message_type === "ACK");
    const two = offers.length > 1;
    const last = (address) => `.${address.split(".").at(-1)}`;
    return {
      discover: seen.discover ? ok("Sent") : none("Not sent"),
      offer: !offers.length ? bad("None") : two ? changed("Two offers") : right(offers[0]) ? ok("Right values") : changed("Wrong values"),
      request: !seen.request ? none("Not sent") : ok(two ? `Sent to ${last(choice.selected_server)}` : "Sent"),
      ack: !ack ? none("Not sent") : !right(ack) ? changed("Wrong values") : ok(two ? `From ${last(ack.server_identifier)}` : "Right values")
    };
  };

  const cases = {
    dns: json("packet-native-v11/cases/dns-failure/validation.json"),
    tcp: json("packet-native-v11/cases/tcp-reset-retransmission/validation.json"),
    arp: json("packet-native-v11/cases/arp-duplicate-ip/validation.json"),
    mtu: json("packet-native-v11/cases/icmp-path-mtu/validation.json")
  };
  const readings = {
    dns: (item) => (item.rcode === 0 && item.answer ? ok("Resolved") : item.rcode === 3 ? bad("NXDOMAIN") : bad("Failed")),
    tcp: (item) => (item.reset_frames === 0 && item.echo_verified ? ok("No reset") : bad("Reset")),
    arp: (item) => {
      const owners = new Set(item.selected_fields.map((fields) => fields[1])).size;
      if (owners !== item.distinct_owners) throw new Error("ARP owners do not add up.");
      return owners === 1 ? ok("1 MAC") : bad(`${owners} MACs`);
    },
    mtu: (item) => (item.identical_df_payload_delivered ? ok("Delivered") : item.icmp_type === 3 && item.icmp_code === 4 ? bad("Too big") : bad("Failed"))
  };
  const packet = (id) =>
    Object.fromEntries(Object.keys(cases).map((name) => [name, name === id ? readings[name](cases[name].failure) : none("Separate case")]));

  const inventory = (state) => {
    const { drift } = json(`network-inventory-v5/${state}/drift.json`);
    const scanned = text(`network-inventory-v5/${state}/scan-command.txt`).split(/\s+/);
    const types = (device) => drift.filter((item) => item.device_id === device).map((item) => item.type);
    const listed = (device) => {
      const moved = drift.find((item) => item.device_id === device && item.type === "changed_ip");
      if (moved) return changed(`Now at .${moved.details.observed[0].split(".").at(-1)}`);
      return types(device).includes("missing_device") ? bad("No reply") : ok("Found");
    };
    const extra = drift.filter((item) => item.type === "new_device").map((item) => item.device_id);
    return {
      router: listed("edge-router"),
      workstation: listed("support-workstation"),
      backup: listed("backup-nas"),
      printer: listed("office-printer"),
      // An address that was left out of the scan cannot be called empty.
      "new-device": !scanned.includes("198.51.100.60")
        ? none("Not scanned")
        : !extra.length ? none("Not seen") : types(extra[0]).includes("uncertain_observation") ? changed("Uncertain") : changed("New")
    };
  };

  // curl reports the first certificate check that fails, and sends no request.
  const tls = (path) => {
    const record = text(`tls-service-trust/${path}.txt`);
    if (value(record, "http_code") === "200" && value(record, "ssl_verify_result") === "0")
      return { tcp: ok("Open"), issuer: ok("Trusted"), hostname: ok("Matches"), https: ok("HTTP 200") };
    if (/unable to get local issuer certificate/.test(record))
      return { tcp: ok("Open"), issuer: bad("Not trusted"), hostname: none("Not reached"), https: none("Not reached") };
    if (/no alternative certificate subject name matches/.test(record))
      return { tcp: ok("Open"), issuer: ok("Trusted"), hostname: bad("No match"), https: none("Not reached") };
    throw new Error(`Unknown certificate result in ${path}.`);
  };

  const smb = (path) => {
    const record = text(`smb-share-access/${path}.txt`);
    const stopped = { filesystem: none("Not reached"), file: none("Not reached") };
    if (/^session setup failed/.test(record)) return { service: ok("Answered"), auth: bad("Refused"), share: none("Not reached"), ...stopped };
    if (/^tree connect failed/.test(record)) return { service: ok("Answered"), auth: ok("Signed in"), share: bad("Denied"), ...stopped };
    const settings = text("smb-share-access/corrected-boundary.txt");
    if (!/getting file \\readme\.txt of size 25/.test(record)) throw new Error("No file read in the SMB retest.");
    return {
      service: ok("Answered"),
      auth: ok("Signed in"),
      share: /valid users = .*\bauditor\b/.test(settings) ? changed("User added") : bad("Denied"),
      filesystem: /\(auditor\) groups=.*\(labuser\)/.test(settings) ? changed("Group added") : bad("Denied"),
      file: ok("Read")
    };
  };

  const proxy = (path, config) => {
    const record = text(`reverse-proxy-path/${path}.txt`);
    const healthy = /^service=inventory-api status=healthy$/m.test(record);
    if (!config) return { client: ok("Sent"), proxy: none("Not used"), upstream: none("Not used"), backend: healthy ? ok("Healthy") : bad("Failed") };
    const code = record.match(/HTTP\/1\.1 (\d+)/)[1];
    const port = text(`reverse-proxy-path/${config}.txt`).match(/proxy_pass http:\/\/backend:(\d+)\//)[1];
    const refused = code === "502" && text("reverse-proxy-path/upstream-error.txt").includes(`Connection refused) while connecting to upstream`);
    return {
      client: code === "200" ? ok("Got 200") : bad(`Got ${code}`),
      proxy: ok("Answered"),
      upstream: refused ? bad(`${port} refused`) : changed(port),
      backend: healthy ? ok("Healthy") : none("Not reached")
    };
  };

  const ssh = (path) => {
    const record = text(`ssh-access-permissions/${path}.txt`);
    const service = /reachable/.test(text("ssh-access-permissions/service-reachable.txt")) ? ok("Reachable") : bad("Closed");
    const stopped = { account: none("Not reached"), command: none("Not reached") };
    if (/This private key will be ignored/.test(record))
      return { service, "key-mode": bad(record.match(/Permissions (\d+) for/)[1]), "key-match": none("Not offered"), ...stopped };
    if (/Permission denied \(publickey\)/.test(record)) return { service, "key-mode": ok("No warning"), "key-match": bad("Refused"), ...stopped };
    const mode = value(text("ssh-access-permissions/key-mode-correction.txt"), "after");
    if (!/^unknown@.*Permission denied/.test(text("ssh-access-permissions/negative-boundary.txt"))) throw new Error("The unknown account was not refused.");
    return { service, "key-mode": changed(mode), "key-match": ok("Accepted"), account: ok("Allowed"), command: value(record, "retest-sentinel") ? ok("File read") : bad("Failed") };
  };

  const release = (path, install, after) => {
    const record = text(`endpoint-deployment-rollback/${path}.txt`);
    const log = install && text(`endpoint-deployment-rollback/${install}.txt`);
    const data = text("endpoint-deployment-rollback/data-boundary.txt");
    const kept = ["config_sha256", "user_state_sha256"].every((key) => after && value(data, `${key}_before`) === value(data, `${key}_${after}`));
    const failed = /health_error=/.test(record);
    const version = failed ? value(record, "activated_version") : value(record, "version");
    const verified = log && value(log, "expected_sha256") === value(log, "actual_sha256") && value(log, "declared_version") === value(log, "activated_version");
    return {
      package: verified ? ok("Verified") : none("Not recorded"),
      activation: path === "rollback-retest" ? changed("Restored") : !log ? none("Not recorded") : failed ? ok("Done") : changed("Done"),
      health: failed ? bad("Failed") : value(record, "status") === "healthy" ? ok("Healthy") : bad("Failed"),
      active: failed ? bad(version) : ok(version),
      data: !after ? ok(value(record, "config_sha256") && value(record, "user_state_sha256") ? "Recorded" : "Missing") : kept ? ok("Unchanged") : bad("Changed")
    };
  };

  return {
    "windows-endpoint-readiness": {
      "dns-fault": windows("dns-only/failure"),
      "wrong-network": windows("wrong-static-network/failure"),
      retest: same([windows("dns-only/post-correction"), windows("wrong-static-network/rollback")])
    },
    "network-access-control": { baseline: cisco("baseline", "baseline"), "inserted-fault": cisco("broken", "broken"), correction: cisco("corrected", "corrected") },
    "dhcp-failure-isolation": {
      "no-offer": dhcp("no-offer"),
      "wrong-options": dhcp("incorrect-options"),
      "two-servers": dhcp("competing-server"),
      retest: dhcp("clean-repeat")
    },
    "packet-triage-library": {
      ...Object.fromEntries(Object.keys(cases).map((id) => [id, packet(id)])),
      retest: Object.fromEntries(Object.keys(cases).map((id) => [id, readings[id](cases[id].post_change)]))
    },
    "network-inventory-drift": { baseline: inventory("baseline"), differences: inventory("failure"), retest: inventory("correction") },
    "tls-service-trust": { "wrong-hostname": tls("hostname-fault"), "untrusted-issuer": tls("untrusted-ca-fault"), verified: tls("separate-retest") },
    "smb-share-access": { "bad-password": smb("bad-credentials"), "access-denied": smb("authorization-fault"), retest: smb("separate-retest") },
    "reverse-proxy-path": {
      direct: proxy("direct-upstream-pass"),
      "proxy-fault": proxy("proxy-fault", "broken-config"),
      retest: same([proxy("correction-response", "corrected-config"), proxy("separate-retest-response", "corrected-config")])
    },
    "ssh-access-permissions": { "wrong-key": ssh("wrong-key"), "unsafe-mode": ssh("unsafe-key-mode"), retest: ssh("separate-retest") },
    "endpoint-deployment-rollback": {
      baseline: release("baseline"),
      "failed-release": release("controlled-failure", "controlled-failure", "after_failure"),
      rollback: release("rollback-retest", null, "after_failure"),
      corrected: release("separate-retest", "correction", "after_correction")
    }
  };
}
