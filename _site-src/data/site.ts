// "documented" means the owner holds the record (for example a certificate) and
// its dates are known. "self-reported" means it is listed
// without having been checked with the issuer. "owner-attested" items stay off
// the public pages.
export type VerificationState =
  | "verified"
  | "documented"
  | "self-reported"
  | "owner-attested"
  | "lab-demonstrated"
  | "source-cited"
  | "withheld";

export type ClaimRecord = {
  id: string;
  exactClaim: string;
  publicWording: string;
  evidenceSource: string;
  limitation: string;
  verification: VerificationState;
};

export const profile = {
  name: "Gary Virk",
  role: "IT Specialist",
  focus: "Endpoint support and network troubleshooting.",
  location: "Mississauga, Ontario, Canada",
  shortLocation: "Mississauga, Ontario",
  status: "Mississauga, ON · Open to IT support & networking roles",
  email: "i@garyvirk.com",
  linkedin: "https://www.linkedin.com/in/gary-virk/",
  introduction:
    "Gary Virk is an IT specialist in Mississauga, Ontario. On-site endpoint support at Cummins for Dell Canada, a CCNA, and ten documented troubleshooting labs."
} as const;

/** Made from the resume page by scripts/build-resume-pdf.mjs. */
export const resumePdf = "/gary-virk-resume.pdf";

export const experience = [
  {
    company: "Experis / Manpower Services Canada Ltd.",
    assignment: "Dell Canada assignment at Cummins",
    role: "Field Service / End-User Support Technician",
    location: "Mississauga, Ontario",
    period: "May 2023 to December 2025",
    summary:
      "Provided on-site end-user support for Windows endpoints, Dell hardware, software, device-level connectivity, imaging, deployment, and ServiceNow ticket records.",
    /** The highlights below, broken into short items for the homepage. */
    pillars: [
      {
        name: "Diagnose",
        items: ["Windows, Microsoft Office, and other software", "Wired and Wi-Fi connections", "Dell hardware"]
      },
      {
        name: "Deploy and repair",
        items: ["Imaging, configuration, and deployment", "Repair and replacement", "Laptops, desktops, workstations, and peripherals"]
      },
      {
        name: "Document",
        items: ["Tickets managed in ServiceNow", "Diagnosis and actions taken", "Resolution or escalation"]
      }
    ],
    highlights: [
      "Diagnosed problems with Windows, Microsoft Office, other software, wired and Wi-Fi connections, and Dell hardware.",
      "Imaged, configured, deployed, repaired, and replaced laptops, desktops, workstations, and peripherals.",
      "Managed tickets in ServiceNow and recorded the diagnosis, the actions taken, and the resolution or escalation."
    ]
  }
] as const;

export const education = [
  {
    school: "St. Clair College",
    location: "Windsor, Ontario",
    program: "Computer Systems Technician - Networking",
    credential: "Ontario College Diploma",
    detail:
      "Coursework in networking, system configuration, programming, databases, web technologies, and technical communication."
  }
] as const;

export type Skill = {
  name: string;
  onSite?: boolean;
  labs?: string[];
};

// Each skill says where it was used: at work, in a published lab, or both.
export const skills: Skill[] = [
  { name: "Windows imaging, setup, and deployment", onSite: true },
  { name: "Dell laptop, desktop, and workstation repair", onSite: true },
  { name: "Microsoft Office and software support", onSite: true },
  { name: "Peripheral setup and replacement", onSite: true },
  { name: "ServiceNow tickets, notes, and escalations", onSite: true },
  { name: "Wired and Wi-Fi connectivity", onSite: true, labs: ["windows-endpoint-readiness"] },
  { name: "DNS and DHCP", labs: ["windows-endpoint-readiness", "dhcp-failure-isolation"] },
  { name: "Cisco access lists and 802.1Q", labs: ["network-access-control"] },
  { name: "Packet capture with TShark and tcpdump", labs: ["packet-triage-library", "dhcp-failure-isolation"] },
  { name: "PowerShell", labs: ["windows-endpoint-readiness"] },
  { name: "Python and Nmap", labs: ["network-inventory-drift"] },
  { name: "File shares and permissions", labs: ["smb-share-access"] },
  { name: "HTTPS certificates, Nginx, and SSH", labs: ["tls-service-trust", "reverse-proxy-path", "ssh-access-permissions"] }
];

// Listed without dates.
export const credentials = [
  { name: "Cisco CCNA", issuer: "cisco", detail: "Certified", verification: "documented" },
  { name: "CompTIA A+", issuer: "comptia", detail: "Certified", verification: "self-reported" },
  { name: "CompTIA Network+", issuer: "comptia", detail: "Certified", verification: "self-reported" },
  { name: "CompTIA CIOS", issuer: "comptia", detail: "Certified", verification: "self-reported" }
] as const;

export const claimRegister: ClaimRecord[] = [
  {
    id: "profile-role-01",
    exactClaim: "Gary is targeting IT support and networking roles.",
    publicWording: profile.role,
    evidenceSource: "Current portfolio positioning and supplied professional profile.",
    limitation: "This headline does not replace the official title used in each employment record.",
    verification: "verified"
  },
  {
    id: "experience-cummins-01",
    exactClaim:
      "Gary worked for Manpower Services Canada Ltd., operating as Experis, as a Field Service / End-User Support Technician from May 15, 2023 to December 17, 2025, assigned to Dell Canada and working on site at Cummins.",
    publicWording:
      "Field Service / End-User Support Technician, Experis / Manpower Services Canada Ltd., Dell Canada assignment at Cummins, May 2023 to December 2025.",
    evidenceSource: "Employment reference letter issued April 15, 2026.",
    limitation: "The public month range omits exact days; employer, assignment, and client site are shown separately.",
    verification: "verified"
  },
  {
    id: "education-01",
    exactClaim:
      "Gary earned an Ontario College Diploma in Computer Systems Technician - Networking from St. Clair College.",
    publicWording:
      "Ontario College Diploma, Computer Systems Technician - Networking, St. Clair College.",
    evidenceSource: "St. Clair College diploma and official transcript.",
    limitation: "The public website omits student identifiers and transcript details.",
    verification: "verified"
  },
  {
    id: "credential-ccna-01",
    exactClaim: "Gary earned a Cisco CCNA.",
    publicWording: "Cisco CCNA, Certified.",
    evidenceSource: "Certificate and professional profile, June 2026.",
    limitation: "Not checked with Cisco. No dates are shown.",
    verification: "documented"
  },
  {
    id: "credential-comptia-01",
    exactClaim: "Gary earned CompTIA A+, Network+, and CIOS.",
    publicWording: "CompTIA A+, Network+, and CIOS, Certified.",
    evidenceSource: "Professional profile, June 2026.",
    limitation: "Not checked with CompTIA. No dates or current status are stated.",
    verification: "self-reported"
  },
  {
    id: "profile-scope-01",
    exactClaim:
      "Gary has supported Windows endpoints, Dell hardware, software, device-level network connectivity, imaging, deployments, and ServiceNow ticket records.",
    publicWording:
      "Windows endpoints, Dell hardware, software, device-level connectivity, imaging, deployments, and ServiceNow ticket records.",
    evidenceSource: "Employment reference letter issued April 15, 2026.",
    limitation:
      "The website does not add unsupported scale, SLA, volume, L3 ownership, server administration, or business-outcome claims.",
    verification: "verified"
  }
];
