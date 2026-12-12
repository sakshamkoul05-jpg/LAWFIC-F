import { test } from "node:test";
import assert from "node:assert/strict";
import { can, isStaffRole, mayChange, ROLE_RANK, type Capability, type StaffRole } from "./staff-roles.ts";

/**
 * The ladder as the pages see it. The database is still the rule — these
 * tests only pin the mirror, so a rank moved on one side and forgotten on
 * the other fails here rather than in someone's admin panel.
 */

test("every role sits at the rank the migration gives it", () => {
  assert.deepEqual(ROLE_RANK, { owner: 40, admin: 30, staff: 20, guest: 10 });
});

test("staff may operate the back office but not change invoices", () => {
  assert.equal(can("staff", "operate"), true);
  assert.equal(can("staff", "invoices"), false);
  assert.equal(can("staff", "settings"), false);
  assert.equal(can("staff", "people"), false);
});

test("admin and owner may change invoices", () => {
  assert.equal(can("admin", "invoices"), true);
  assert.equal(can("owner", "invoices"), true);
});

test("guest may only look", () => {
  for (const cap of ["operate", "invoices", "settings", "people"] as Capability[]) {
    assert.equal(can("guest", cap), false, `guest must not have ${cap}`);
  }
  assert.equal(can("guest", "view"), true);
});

test("no seat means no capability at all", () => {
  for (const cap of ["view", "operate", "invoices", "settings", "people"] as Capability[]) {
    assert.equal(can(null, cap), false);
  }
});

test("a seat is recognised only when the role name is one of the four", () => {
  assert.equal(isStaffRole("staff"), true);
  assert.equal(isStaffRole("superuser"), false);
  assert.equal(isStaffRole(null), false);
});

test("nobody hands out a role above their own, or edits their own", () => {
  const owner = { id: "u-owner", role: "owner" as StaffRole };
  const staff = { id: "u-staff", role: "staff" as StaffRole };

  assert.equal(mayChange(staff, { id: "u-other", role: "staff" }).allowed, false);
  assert.equal(mayChange(owner, { id: "u-other", role: "admin" }).allowed, true);
  assert.equal(mayChange(owner, owner).allowed, false);
});
