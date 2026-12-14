import { describe, expect, it } from "vitest";
import {
  canComment,
  canDownloadBackup,
  canCreateUseCase,
  canDeleteUseCase,
  canEditUseCase,
  canLinkUseCases,
  canMoveUseCaseStatus,
  canQualify,
  canUnlinkUseCases,
  canUseChat,
  canViewCoachLearnings,
  canViewPulse,
  canViewTrash,
  offersLaunchButton,
  visibleHistoryNote,
} from "./permissions";

const uc = {
  createdById: "creator",
  ownerUserId: "owner",
  authorUserIds: ["author-1", "author-2"],
};

describe("use case editing", () => {
  it("admins edit everything", () => {
    expect(canEditUseCase({ id: "someone", role: "admin" }, uc)).toBe(true);
  });

  it("contributors edit records they created, own, or authored", () => {
    expect(canEditUseCase({ id: "creator", role: "contributor" }, uc)).toBe(true);
    expect(canEditUseCase({ id: "owner", role: "contributor" }, uc)).toBe(true);
    expect(canEditUseCase({ id: "author-2", role: "contributor" }, uc)).toBe(
      true,
    );
  });

  it("an AI Lead cannot edit someone else's record", () => {
    expect(canEditUseCase({ id: "stranger", role: "contributor" }, uc)).toBe(
      false,
    );
  });

  it("viewers are read-only even on records naming them", () => {
    expect(canEditUseCase({ id: "owner", role: "viewer" }, uc)).toBe(false);
  });
});

/**
 * Moving a record is program knowledge, like linking — so leads reach records
 * they had no hand in. Which *transitions* they may make is canSetStatus's
 * question (domain.test.ts): pre-Qualified only, the gate stays Kate's.
 */
describe("the trash", () => {
  it("admins trash any record", () => {
    expect(canDeleteUseCase({ id: "someone", role: "admin" }, uc)).toBe(true);
  });

  it("a record's own people trash it, whatever their writing role", () => {
    for (const role of ["employee", "contributor"] as const) {
      expect(canDeleteUseCase({ id: "creator", role }, uc)).toBe(true);
      expect(canDeleteUseCase({ id: "owner", role }, uc)).toBe(true);
      expect(canDeleteUseCase({ id: "author-1", role }, uc)).toBe(true);
    }
  });

  it("nobody else does — not even an AI Lead, who may move any record", () => {
    expect(canDeleteUseCase({ id: "stranger", role: "contributor" }, uc)).toBe(
      false,
    );
    expect(canDeleteUseCase({ id: "stranger", role: "employee" }, uc)).toBe(
      false,
    );
  });

  it("viewers never, even on a record that names them", () => {
    expect(canDeleteUseCase({ id: "owner", role: "viewer" }, uc)).toBe(false);
  });

  it("only admins see the trash or restore from it", () => {
    expect(canViewTrash("admin")).toBe(true);
    expect(canViewTrash("contributor")).toBe(false);
    expect(canViewTrash("employee")).toBe(false);
    expect(canViewTrash("viewer")).toBe(false);
  });
});

describe("moving records through the pipeline", () => {
  it("admins and AI Leads move any record", () => {
    expect(canMoveUseCaseStatus({ id: "stranger", role: "admin" }, uc)).toBe(
      true,
    );
    expect(
      canMoveUseCaseStatus({ id: "stranger", role: "contributor" }, uc),
    ).toBe(true);
  });

  it("employees move records they created, own, or authored — and no others", () => {
    expect(canMoveUseCaseStatus({ id: "creator", role: "employee" }, uc)).toBe(
      true,
    );
    expect(canMoveUseCaseStatus({ id: "owner", role: "employee" }, uc)).toBe(
      true,
    );
    expect(canMoveUseCaseStatus({ id: "author-1", role: "employee" }, uc)).toBe(
      true,
    );
    expect(canMoveUseCaseStatus({ id: "stranger", role: "employee" }, uc)).toBe(
      false,
    );
  });

  it("viewers move nothing, even records naming them", () => {
    expect(canMoveUseCaseStatus({ id: "owner", role: "viewer" }, uc)).toBe(
      false,
    );
  });
});

describe("the Move to Launched button", () => {
  it("shows on your own record, before Launched, for AI Leads and employees", () => {
    expect(
      offersLaunchButton({ id: "author-1", role: "contributor" }, uc, "in_testing"),
    ).toBe(true);
    expect(
      offersLaunchButton({ id: "owner", role: "employee" }, uc, "in_discovery"),
    ).toBe(true);
    expect(
      offersLaunchButton({ id: "creator", role: "admin" }, uc, "under_construction"),
    ).toBe(true);
  });

  it("stays off records that are not yours, though AI Leads may move them", () => {
    const lead = { id: "stranger", role: "contributor" as const };
    expect(canMoveUseCaseStatus(lead, uc)).toBe(true);
    expect(offersLaunchButton(lead, uc, "in_testing")).toBe(false);
    expect(
      offersLaunchButton({ id: "stranger", role: "admin" }, uc, "in_testing"),
    ).toBe(false);
  });

  it("is gone once the record is Launched or past it", () => {
    const me = { id: "author-1", role: "contributor" as const };
    expect(offersLaunchButton(me, uc, "launched")).toBe(false);
    expect(offersLaunchButton(me, uc, "qualified")).toBe(false);
    expect(offersLaunchButton(me, uc, "confirmed_positive_roi")).toBe(false);
    // Not even for an admin, who could demote: the button only ever moves forward.
    expect(
      offersLaunchButton({ id: "creator", role: "admin" }, uc, "qualified"),
    ).toBe(false);
  });

  it("never shows to viewers, even on a record naming them", () => {
    expect(
      offersLaunchButton({ id: "owner", role: "viewer" }, uc, "in_testing"),
    ).toBe(false);
  });
});

describe("role gates", () => {
  it("only contributors and admins create", () => {
    expect(canCreateUseCase("viewer")).toBe(false);
    expect(canCreateUseCase("contributor")).toBe(true);
    expect(canCreateUseCase("admin")).toBe(true);
  });

  it("only admins qualify", () => {
    expect(canQualify("contributor")).toBe(false);
    expect(canQualify("admin")).toBe(true);
  });

  it("pulse charts are admin-only", () => {
    expect(canViewPulse("viewer")).toBe(false);
    expect(canViewPulse("contributor")).toBe(false);
    expect(canViewPulse("admin")).toBe(true);
  });

  it("coach learnings are admin-only", () => {
    expect(canViewCoachLearnings("viewer")).toBe(false);
    expect(canViewCoachLearnings("contributor")).toBe(false);
    expect(canViewCoachLearnings("admin")).toBe(true);
  });

  // Every status note and every sign-in address, in one file.
  it("only an admin takes a backup", () => {
    expect(canDownloadBackup("viewer")).toBe(false);
    expect(canDownloadBackup("employee")).toBe(false);
    expect(canDownloadBackup("contributor")).toBe(false);
    expect(canDownloadBackup("admin")).toBe(true);
  });

  it("every role comments — viewers included, on purpose", () => {
    expect(canComment("viewer")).toBe(true);
    expect(canComment("contributor")).toBe(true);
    expect(canComment("admin")).toBe(true);
  });

  it("every AI lead links workflows, viewers don't", () => {
    expect(canLinkUseCases("viewer")).toBe(false);
    expect(canLinkUseCases("contributor")).toBe(true);
    expect(canLinkUseCases("admin")).toBe(true);
  });
});

describe("history-note redaction", () => {
  const roiNote = {
    toStatus: "confirmed_positive_roi",
    note: "Annual ROI ~$120k in saved CSS hours",
  } as const;
  const rejectionNote = {
    toStatus: "launched",
    note: "Rejected at the Qualified gate: adoption evidence is one team",
  } as const;

  it("admins see the confirmed-ROI note", () => {
    expect(visibleHistoryNote(roiNote, "admin")).toBe(roiNote.note);
  });

  it("viewers and contributors never see the confirmed-ROI note", () => {
    expect(visibleHistoryNote(roiNote, "viewer")).toBeNull();
    expect(visibleHistoryNote(roiNote, "contributor")).toBeNull();
  });

  it("every role still sees other transition notes", () => {
    expect(visibleHistoryNote(rejectionNote, "viewer")).toBe(rejectionNote.note);
    expect(visibleHistoryNote(rejectionNote, "contributor")).toBe(
      rejectionNote.note,
    );
    expect(visibleHistoryNote(rejectionNote, "admin")).toBe(rejectionNote.note);
  });

  it("a noteless entry stays noteless for everyone", () => {
    const bare = { toStatus: "confirmed_positive_roi", note: null } as const;
    expect(visibleHistoryNote(bare, "admin")).toBeNull();
    expect(visibleHistoryNote(bare, "viewer")).toBeNull();
  });
});

describe("linking workflows", () => {
  const link = { createdById: "linker" };
  const other = {
    createdById: "other-creator",
    ownerUserId: "other-owner",
    authorUserIds: [],
  };

  it("a lead can link records they had no hand in", () => {
    expect(canLinkUseCases("contributor")).toBe(true);
  });

  it("whoever made the link can remove it", () => {
    expect(
      canUnlinkUseCases({ id: "linker", role: "contributor" }, link, [uc, other]),
    ).toBe(true);
  });

  it("someone on either record can remove a link they didn't make", () => {
    expect(
      canUnlinkUseCases({ id: "owner", role: "contributor" }, link, [uc, other]),
    ).toBe(true);
    expect(
      canUnlinkUseCases({ id: "other-owner", role: "contributor" }, link, [
        uc,
        other,
      ]),
    ).toBe(true);
  });

  it("admins remove any link", () => {
    expect(canUnlinkUseCases({ id: "stranger", role: "admin" }, link, [])).toBe(
      true,
    );
  });

  it("a bystander can't remove someone else's link", () => {
    expect(
      canUnlinkUseCases({ id: "stranger", role: "contributor" }, link, [
        uc,
        other,
      ]),
    ).toBe(false);
  });
});

describe("employees", () => {
  it("log use cases", () => {
    expect(canCreateUseCase("employee")).toBe(true);
  });

  it("edit records they created, own, or authored — and no others", () => {
    expect(canEditUseCase({ id: "creator", role: "employee" }, uc)).toBe(true);
    expect(canEditUseCase({ id: "owner", role: "employee" }, uc)).toBe(true);
    expect(canEditUseCase({ id: "author-1", role: "employee" }, uc)).toBe(true);
    expect(canEditUseCase({ id: "stranger", role: "employee" }, uc)).toBe(false);
  });

  it("cannot link workflows — the one place they are narrower than an AI Lead", () => {
    expect(canLinkUseCases("employee")).toBe(false);
    expect(canLinkUseCases("contributor")).toBe(true);
  });

  it("can still unlink from a record they can edit", () => {
    expect(
      canUnlinkUseCases({ id: "creator", role: "employee" }, { createdById: "someone" }, [uc]),
    ).toBe(true);
  });

  it("comment, like everyone", () => {
    expect(canComment("employee")).toBe(true);
  });

  it("see none of the three admin-only reads", () => {
    expect(canViewPulse("employee")).toBe(false);
    expect(canViewCoachLearnings("employee")).toBe(false);
    expect(canQualify("employee")).toBe(false);
  });

  it("do not see annual-ROI notes", () => {
    expect(
      visibleHistoryNote(
        { toStatus: "confirmed_positive_roi", note: "saves 400 hours" },
        "employee",
      ),
    ).toBeNull();
  });
});

describe("viewers stay out of the casebook's write surface", () => {
  it("is the only role that cannot create", () => {
    expect(canCreateUseCase("viewer")).toBe(false);
    expect(canCreateUseCase("employee")).toBe(true);
    expect(canCreateUseCase("contributor")).toBe(true);
    expect(canCreateUseCase("admin")).toBe(true);
  });
});

/**
 * Coach conversations are personal. Everything Discovery persists hangs off
 * this one rule, so it is asserted here rather than trusted to two callers
 * happening to agree.
 */
describe("a Coach conversation belongs to one person", () => {
  it("lets its owner act on it", () => {
    expect(canUseChat("user-1", "user-1")).toBe(true);
  });

  it("keeps everybody else out", () => {
    expect(canUseChat("user-1", "user-2")).toBe(false);
  });

  // Not a hole: the proposal card renders when the tool call completes, which
  // is before /api/coach writes the chat row on stream end. A chat id with no
  // row is owned by nobody, and a quick click should not lose its checkpoint.
  it("allows a chat id that nobody owns yet", () => {
    expect(canUseChat(null, "user-1")).toBe(true);
    expect(canUseChat(undefined, "user-1")).toBe(true);
  });
});
