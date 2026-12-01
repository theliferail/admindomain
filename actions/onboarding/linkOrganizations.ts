import type { Hospital } from "@/actions/hospitals/gethospitals";
import type { Lab } from "@/actions/labs/getlabsbyid";
import type { Pharmacy } from "@/actions/pharmacies/getpharmacybyid";
import type { Organization } from "@/actions/onboarding/getOrganizations";

export type RegisteredBusinesses = {
  hospitals: Hospital[];
  pharmacies: Pharmacy[];
  labs: Lab[];
};

type Candidate = { id: string; name?: string; email?: string; adminUserId?: string };

const norm = (value?: string) => value?.trim().toLowerCase() ?? "";

/**
 * Finds the registered business for an onboarding organisation.
 * Tries admin user ID first (pharmacies only), then email, then name — the
 * name match is only used when exactly one business has that name.
 */
function findMatch(org: Organization, candidates: Candidate[]) {
  if (org.adminUserId) {
    const byAdmin = candidates.find((c) => c.adminUserId && c.adminUserId === org.adminUserId);
    if (byAdmin) return byAdmin.id;
  }

  const email = norm(org.email);
  if (email) {
    const byEmail = candidates.find((c) => norm(c.email) === email);
    if (byEmail) return byEmail.id;
  }

  const name = norm(org.name);
  if (name) {
    const byName = candidates.filter((c) => norm(c.name) === name);
    if (byName.length === 1) return byName[0].id;
  }

  return undefined;
}

/**
 * The onboarding API doesn't return the hospital/pharmacy/lab ID an organisation
 * registered, so fill in `hospitalId` / `pharmacyId` / `labId` by matching each
 * organisation against the registered businesses of its type.
 */
export function linkOrganizations(
  organizations: Organization[],
  { hospitals, pharmacies, labs }: RegisteredBusinesses,
): Organization[] {
  const hospitalCandidates = hospitals.map((h) => ({ id: h.id, name: h.hospitalName, email: h.emailAddress }));
  const pharmacyCandidates = pharmacies.map((p) => ({
    id: p.id,
    name: p.pharmacyName,
    email: p.emailAddress,
    adminUserId: p.adminUserId,
  }));
  const labCandidates = labs.map((l) => ({ id: l.id, name: l.labName, email: l.emailAddress }));

  return organizations.map((org) => {
    if (org.type === "HOSPITAL") {
      return { ...org, hospitalId: org.hospitalId ?? findMatch(org, hospitalCandidates) };
    }
    if (org.type === "PHARMACY") {
      return { ...org, pharmacyId: org.pharmacyId ?? findMatch(org, pharmacyCandidates) };
    }
    return { ...org, labId: org.labId ?? findMatch(org, labCandidates) };
  });
}
