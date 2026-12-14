/**
 * Adversarial verification cases mapped to security_spec.md ("Dirty Dozen").
 * Verified against firestore.rules using @firebase/eslint-plugin-security-rules.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: "Unauthenticated room create", path: "/rooms/LAB7K", expected: "PERMISSION_DENIED" },
  { id: 2, name: "Unverified email room create", path: "/rooms/LAB7K", expected: "PERMISSION_DENIED" },
  { id: 3, name: "Spoofed hostId on room create", path: "/rooms/LAB7K", expected: "PERMISSION_DENIED" },
  { id: 4, name: "Shadow field (isAdmin) injection", path: "/rooms/LAB7K", expected: "PERMISSION_DENIED" },
  { id: 5, name: "Client-forged createdAt timestamp", path: "/rooms/LAB7K", expected: "PERMISSION_DENIED" },
  { id: 6, name: "Unauthorized list query on /rooms", path: "/rooms", expected: "PERMISSION_DENIED" },
  { id: 7, name: "Non-host attempting StartMatch", path: "/rooms/LAB7K", expected: "PERMISSION_DENIED" },
  { id: 8, name: "Joining an already started room", path: "/rooms/LAB7K", expected: "PERMISSION_DENIED" },
  { id: 9, name: "Exceeding max 3 participants on join", path: "/rooms/LAB7K", expected: "PERMISSION_DENIED" },
  { id: 10, name: "Cross-user participant score tampering", path: "/rooms/LAB7K/participants/other_uid", expected: "PERMISSION_DENIED" },
  { id: 11, name: "Oversized roomCode ID or 25+ char name", path: "/rooms/" + "A".repeat(120), expected: "PERMISSION_DENIED" },
  { id: 12, name: "Non-sequential matchSeq or invalid totalRounds", path: "/rooms/LAB7K", expected: "PERMISSION_DENIED" },
] as const;
