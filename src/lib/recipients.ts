import type { Recipient } from "@/lib/types";

const aliases: Record<string, string[]> = {
  email: ["email", "mail", "emailaddress", "workemail", "gmail", "emailid"],
  name: ["name", "fullname", "contactname", "leadname", "person"],
  firstName: ["firstname", "givenname", "fname"],
  lastName: ["lastname", "surname", "familyname", "lname"],
  company: [
    "company",
    "organization",
    "organisation",
    "institute",
    "institution",
    "university",
    "lab",
    "employer",
  ],
  role: ["role", "title", "jobtitle", "position", "designation", "occupation"],
  researchArea: [
    "researcharea",
    "field",
    "department",
    "expertise",
    "specialization",
    "specialisation",
    "focus",
  ],
};

function normalizeHeader(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(value: string) {
  return EMAIL_PATTERN.test(value.trim());
}

function findHeader(headers: string[], keys: string[]) {
  const normalized = headers.map(normalizeHeader);
  return keys
    .map((key) => normalized.indexOf(key))
    .find((index) => index !== -1);
}

function cellToString(value: unknown) {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).trim();
}

export function rowsToRecipients(
  headers: string[],
  rows: unknown[][],
): { recipients: Recipient[]; skipped: number; emailColumnIndex: number } {
  let cleanHeaders = headers.map((header) => cellToString(header));
  let bodyRows = rows;

  // Some CSVs arrive without headers. Detect an email in the first row and
  // treat every row as data in that case.
  const firstRowHasEmail = headers.some((value) => isValidEmail(cellToString(value)));
  const headerHasEmail = cleanHeaders.some(
    (header) => normalizeHeader(header).includes("mail") || isValidEmail(header),
  );

  if (firstRowHasEmail && !headerHasEmail) {
    bodyRows = [headers, ...rows];
    cleanHeaders = cleanHeaders.map((_, index) => `column_${index + 1}`);
  }

  let emailColumnIndex = findHeader(cleanHeaders, aliases.email);
  if (emailColumnIndex === undefined) {
    emailColumnIndex = cleanHeaders.findIndex((header) =>
      normalizeHeader(header).includes("mail"),
    );
  }
  if (emailColumnIndex === undefined) {
    // Last resort: pick the column that contains the most valid emails.
    const scores = cleanHeaders.map((_, columnIndex) => {
      return bodyRows.reduce((score, row) => {
        return score + (isValidEmail(cellToString(row[columnIndex])) ? 1 : 0);
      }, 0);
    });
    const best = scores.indexOf(Math.max(...scores));
    emailColumnIndex = best >= 0 ? best : 0;
  }

  const nameIndex = findHeader(cleanHeaders, aliases.name);
  const firstNameIndex = findHeader(cleanHeaders, aliases.firstName);
  const lastNameIndex = findHeader(cleanHeaders, aliases.lastName);
  const companyIndex = findHeader(cleanHeaders, aliases.company);
  const roleIndex = findHeader(cleanHeaders, aliases.role);
  const researchIndex = findHeader(cleanHeaders, aliases.researchArea);

  const canonicalIndexes = new Set(
    [
      emailColumnIndex,
      nameIndex,
      firstNameIndex,
      lastNameIndex,
      companyIndex,
      roleIndex,
      researchIndex,
    ].filter((index): index is number => index !== undefined),
  );

  const seen = new Set<string>();
  const recipients: Recipient[] = [];
  let skipped = 0;

  bodyRows.forEach((row) => {
    if (!row || row.length === 0) return;

    const email = cellToString(row[emailColumnIndex]).toLowerCase();
    if (!isValidEmail(email) || seen.has(email)) {
      skipped += 1;
      return;
    }

    const first = firstNameIndex !== undefined ? cellToString(row[firstNameIndex]) : "";
    const last = lastNameIndex !== undefined ? cellToString(row[lastNameIndex]) : "";
    const composedName = [first, last].filter(Boolean).join(" ");
    const name =
      (nameIndex !== undefined ? cellToString(row[nameIndex]) : "") ||
      composedName ||
      email.split("@")[0];

    const extras: Record<string, string> = {};
    cleanHeaders.forEach((header, index) => {
      if (canonicalIndexes.has(index)) return;
      const key = header.trim();
      if (!key) return;
      extras[key] = cellToString(row[index]);
    });

    seen.add(email);
    recipients.push({
      email,
      name,
      company: companyIndex !== undefined ? cellToString(row[companyIndex]) : "",
      role: roleIndex !== undefined ? cellToString(row[roleIndex]) : "",
      researchArea:
        researchIndex !== undefined ? cellToString(row[researchIndex]) : "",
      extras,
    });
  });

  return { recipients, skipped, emailColumnIndex };
}

export function templateVariables(recipient: Recipient) {
  const firstName = recipient.name.trim().split(/\s+/)[0] || "";
  const extras = recipient.extras ?? {};
  const extraTags: Record<string, string> = {};

  Object.entries(extras).forEach(([key, value]) => {
    const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, "");
    extraTags[normalized] = value;
    extraTags[key] = value;
  });

  return {
    email: recipient.email,
    name: recipient.name,
    firstName,
    company: recipient.company,
    role: recipient.role,
    title: recipient.role,
    institute: recipient.company,
    researchArea: recipient.researchArea,
    ...extraTags,
  };
}

export function renderTemplate(template: string, recipient: Recipient) {
  const variables = templateVariables(recipient);

  return template.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (_, key: string) => {
    const normalizedKey = key.trim();
    const direct = variables[normalizedKey as keyof typeof variables];
    const lower = variables[normalizedKey.toLowerCase() as keyof typeof variables];
    const value = direct ?? lower;
    if (value) return value;
    if (["name", "firstname"].includes(normalizedKey.toLowerCase())) return "there";
    if (["company", "institute"].includes(normalizedKey.toLowerCase())) {
      return "your team";
    }
    return "";
  });
}

export function emptyRecipient(): Recipient {
  return {
    email: "",
    name: "",
    company: "",
    role: "",
    researchArea: "",
    extras: {},
  };
}

export function sampleRecipients(): Recipient[] {
  return [
    {
      email: "maya.chen@stanford.edu",
      name: "Maya Chen",
      company: "Stanford University",
      role: "Neuroscience researcher",
      researchArea: "memory and sleep",
      extras: {},
    },
    {
      email: "rohan.patel@iitb.ac.in",
      name: "Rohan Patel",
      company: "IIT Bombay",
      role: "Robotics PhD",
      researchArea: "soft robotics",
      extras: {},
    },
    {
      email: "lena.fischer@ethz.ch",
      name: "Lena Fischer",
      company: "ETH Zürich",
      role: "Climate scientist",
      researchArea: "glacier modelling",
      extras: {},
    },
  ];
}
