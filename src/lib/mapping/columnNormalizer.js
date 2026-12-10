export function normalizeName(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .trim()
    // Split camelCase / PascalCase boundaries: firstName -> first_name, certificateID -> certificate_ID
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_");
}

export const FIELD_ALIASES = {
  full_name: [
    "full_name",
    "fullname",
    "name",
    "participant_name",
    "participant",
    "student_name",
    "student",
    "recipient_name",
    "recipient",
    "attendee_name",
    "attendee",
    "candidate_name",
  ],
  first_name: [
    "first_name",
    "firstname",
    "fname",
    "given_name",
    "forename",
  ],
  middle_name: [
    "middle_name",
    "middlename",
    "mname",
  ],
  last_name: [
    "last_name",
    "lastname",
    "lname",
    "surname",
    "family_name",
  ],
  email: [
    "email",
    "email_address",
    "e_mail",
    "mail",
    "participant_email",
  ],
  course_name: [
    "course",
    "course_name",
    "coursename",
    "program",
    "program_name",
    "training",
    "training_name",
    "workshop",
    "track",
    "subject",
  ],
  event_name: [
    "event",
    "event_name",
    "eventname",
    "conference",
    "summit",
    "hackathon",
    "session",
  ],
  certificate_id: [
    "certificate_id",
    "cert_id",
    "certificate_number",
    "serial_number",
    "serial",
    "credential_id",
    "id",
    "code",
    "reference",
  ],
  date: [
    "date",
    "issue_date",
    "issued_date",
    "completion_date",
    "issued_on",
    "completed_at",
  ],
  organization: [
    "organization",
    "organisation",
    "org",
    "company",
    "institution",
    "issuer",
    "academy",
  ],
  signature: [
    "signature",
    "signatory",
    "instructor",
    "director",
    "signer",
  ],
};

export function resolveCanonicalField(normalizedName) {
  if (!normalizedName) return "";
  for (const [canonical, aliases] of Object.entries(FIELD_ALIASES)) {
    if (canonical === normalizedName || aliases.includes(normalizedName)) {
      return canonical;
    }
  }
  return normalizedName;
}
