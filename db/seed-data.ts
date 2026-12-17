/**
 * Appendix A — the paired-couple seed. Written through the service layer so the
 * trace, scoring and events are exactly what real use produces.
 * Seed time values (DECISIONS.md): Horizons 10y Together / 5y Personal; Paths 6 months.
 */
import { eq } from "drizzle-orm";
import type { Level, MemberRef } from "../config/constants";
import { memoryEmitter } from "../server/events";
import { recordSession } from "../server/services/checkins";
import { createNode, listLiveNodes } from "../server/services/nodes";
import { ensureUser, setDisplayName, startManifesto } from "../server/services/orientation";
import { loadScope, type Scope } from "../server/services/scope";
import type { Db } from "./client";
import { activity, manifestoMembers, manifestos } from "./schema";

type Root = { name: string; days: number };
type Path = { name: string; statement: string; root: Root };
type Horizon = {
  name: string;
  statement: string;
  implication: string;
  rationale: string;
  owner: MemberRef | null;
  paths: [Path, Path];
};

export const SEED: Horizon[] = [
  {
    name: "Strong Marriage",
    statement: "To have a strong and supportive marriage where we enable each other to be the best person we can.",
    implication:
      "Ensuring time to talk; being OK with our differences, our strengths and weaknesses; enabling personal and collective growth.",
    rationale:
      "If we can't talk we build a barrier, and it's the wrong dynamic in front of the kids. We must retain our individuality yet be a shared unit — having each other's backs even at the toughest times.",
    owner: null,
    paths: [
      {
        name: "Protect Time Together",
        statement: "We ring-fence distraction-free time.",
        root: { name: "One device-free evening together per week", days: 7 },
      },
      {
        name: "Communicate Openly",
        statement: "We share honestly and promptly, even when hard.",
        root: { name: "Never go to bed on an unresolved argument", days: 1 },
      },
    ],
  },
  {
    name: "Raise Grounded Children",
    statement: "To raise children who are kind, resilient, curious, and secure in who they are.",
    implication: "Consistent parenting, shared values, modelling the behaviour we want to see, presence over perfection.",
    rationale: "Our children learn more from what we do than what we say; a united, grounded home lets them thrive.",
    owner: null,
    paths: [
      {
        name: "Parent as a United Front",
        statement: "Aligned decisions; back each other up.",
        root: { name: "Never undermine the other parent in front of the children", days: 1 },
      },
      {
        name: "Be Present",
        statement: "Full attention at key daily moments.",
        root: { name: "Devices away during family mealtimes", days: 1 },
      },
    ],
  },
  {
    name: "Build Financial Security Together",
    statement: "To build a stable foundation that gives our family freedom, choice, and resilience.",
    implication: "Shared visibility of finances, living within our means, saving consistently, spending aligned to our values.",
    rationale: "Money stress strains relationships; security buys options and reduces conflict.",
    owner: null,
    paths: [
      {
        name: "Decide Money Together",
        statement: "Significant decisions made jointly.",
        root: { name: "Discuss any spend over an agreed threshold before committing", days: 1 },
      },
      {
        name: "Save Consistently",
        statement: "Pay our future selves first.",
        root: { name: "Transfer to savings every month without fail", days: 30 },
      },
    ],
  },
  {
    name: "Be Healthy",
    statement: "To live a healthy, active lifestyle, day and night, weekday and weekend, all year and on holidays.",
    implication: "Time for regular exercise, quality food, and mindfulness.",
    rationale: "To live longer, support my children as I age, stave off injury and lethargy, and keep a well-functioning brain.",
    owner: "member_one",
    paths: [
      {
        name: "Exercise Regularly",
        statement: "Consistent movement, strength, and stamina.",
        root: { name: "Run at least 3 times per week", days: 7 },
      },
      { name: "Eat Well", statement: "Mostly quality, unprocessed food.", root: { name: "No takeaways on weeknights", days: 1 } },
    ],
  },
  {
    name: "Grow Professionally",
    statement: "To keep growing in capability and impact, without sacrificing what matters most.",
    implication: "Deliberate learning, seeking challenge, and boundaries so work serves life.",
    rationale: "Growth keeps work meaningful and secures options; boundaries keep it from consuming everything.",
    owner: "member_one",
    paths: [
      {
        name: "Keep Learning",
        statement: "Continuous investment in skills.",
        root: { name: "Spend at least 2 hours learning each week", days: 7 },
      },
      {
        name: "Protect Boundaries",
        statement: "Work has a defined place.",
        root: { name: "No work emails after 6pm on weekdays", days: 1 },
      },
    ],
  },
  {
    name: "Cultivate Inner Calm",
    statement: "To live with a calmer, more present mind, less ruled by stress and reactivity.",
    implication: "Daily practices that build stillness; noticing triggers early.",
    rationale: "A calm mind makes me a better partner and parent, and lets me enjoy the life we're building.",
    owner: "member_two",
    paths: [
      {
        name: "Practice Mindfulness",
        statement: "Daily space for stillness.",
        root: { name: "10 minutes of mindfulness every day", days: 1 },
      },
      {
        name: "Protect Rest",
        statement: "Prioritise sleep and genuine downtime.",
        root: { name: "In bed by 10:30pm on weeknights", days: 1 },
      },
    ],
  },
];

export type SeedOptions = {
  now?: Date;
  timeZone?: string;
  members?: { id: string; email: string; displayName: string }[];
};

const DAY = 86_400_000;

export const DEFAULT_SEED_MEMBERS = [
  { id: "seed_member_one", email: "member.one@example.com", displayName: "Sam" },
  { id: "seed_member_two", email: "member.two@example.com", displayName: "Jo" },
];

/** Deterministic, gentle variety: mostly growing, a little wilting, one mismatch. */
function growthFor(i: number, week: number, who: number) {
  const pattern = [1, 0, 1, 2, 0, -1, 1, 0];
  return pattern[(i + week + who * 3) % pattern.length]!;
}

export async function seedDemo(db: Db, opts: SeedOptions = {}) {
  const now = opts.now ?? new Date();
  const timeZone = opts.timeZone ?? "Europe/London";
  const [one, two] = opts.members ?? DEFAULT_SEED_MEMBERS;
  if (!one || !two) throw new Error("Seed needs two members");

  // Fresh start for the seed users (idempotent re-seed).
  for (const m of [one, two]) {
    const rows = await db
      .select({ manifestoId: manifestoMembers.manifestoId })
      .from(manifestoMembers)
      .where(eq(manifestoMembers.userId, m.id));
    for (const r of rows) await db.delete(manifestos).where(eq(manifestos.id, r.manifestoId));
  }

  const emit = memoryEmitter();
  const start = new Date(now.getTime() - 63 * DAY);
  for (const m of [one, two]) {
    await ensureUser(db, { id: m.id, email: m.email });
    await setDisplayName(db, m.id, m.displayName);
  }
  const { manifestoId } = await startManifesto(db, one.id, { name: "Our Manifesto", rhythm: "steady" });
  await db
    .insert(manifestoMembers)
    .values({ manifestoId, userId: two.id, memberRef: "member_two", joinedAt: new Date(start.getTime() + DAY) });
  await db.insert(activity).values({ manifestoId, action: "joined", author: "member_two", createdAt: new Date(start.getTime() + DAY) });

  const scopeAt = async (at: Date, userId = one.id): Promise<Scope> => ({ ...(await loadScope(db, userId, emit)), now: () => at });

  let minute = 0;
  const tick = () => new Date(start.getTime() + 2 * DAY + minute++ * 60_000);
  for (const h of SEED) {
    const author = h.owner ?? "together";
    const ownership = h.owner ? ("individual" as const) : ("shared" as const);
    const horizon = await createNode(await scopeAt(tick()), {
      author,
      type: "strategy",
      parentId: null,
      name: h.name,
      statement: h.statement,
      implication: h.implication,
      rationale: h.rationale,
      ownership,
      ownerRef: h.owner,
      horizonValue: h.owner ? 5 : 10,
    });
    for (const p of h.paths) {
      const path = await createNode(await scopeAt(tick()), {
        author,
        type: "principle",
        parentId: horizon.id,
        name: p.name,
        statement: p.statement,
        implication: "",
        rationale: "",
        ownership,
        ownerRef: h.owner,
        horizonValue: 6,
      });
      await createNode(await scopeAt(tick()), {
        author,
        type: "guardrail",
        parentId: path.id,
        name: p.root.name,
        statement: "",
        implication: "",
        rationale: "",
        ownership,
        ownerRef: h.owner,
        horizonValue: p.root.days,
      });
    }
  }

  // Eight weeks of sample check-ins from both voices (trend shape needs history).
  const record = async (level: Level, who: 0 | 1, at: Date, week: number, answers?: (i: number) => Record<string, string> | undefined) => {
    const ref: MemberRef = who === 0 ? "member_one" : "member_two";
    const scope = await scopeAt(at, who === 0 ? one.id : two.id);
    const type = level === "reflection" ? "guardrail" : level === "retrospective" ? "principle" : "strategy";
    const items = (await listLiveNodes(scope, type)).filter((n) => n.ownership === "shared" || n.ownerRef === ref);
    await recordSession(scope, {
      level,
      author: ref,
      timeZone,
      entries: items.map((n, i) => ({ nodeId: n.id, growth: growthFor(i, week, who), answers: answers?.(i) })),
    });
  };
  for (let week = 0; week < 8; week++) {
    const base = start.getTime() + (7 + week * 7) * DAY;
    for (const who of [0, 1] as const) {
      await record("reflection", who, new Date(base + (who + 20) * 3_600_000), week);
      await record("retrospective", who, new Date(base + 2 * DAY + (who + 20) * 3_600_000), week, (i) => ({
        cadence_feel: ["very_consistent", "some_slips", "rarely"][(i + week) % 3]!,
        blocker: ["nothing_flowed", "time", "energy_motivation"][(i + who) % 3]!,
      }));
    }
    if (week % 4 === 3) {
      for (const who of [0, 1] as const) {
        await record("seasonal", who, new Date(base + 4 * DAY + who * 3_600_000), week, () => ({
          still_true: "yes_strongly",
          direction: "steadily",
          pride: "small_wins",
        }));
      }
    }
  }

  return { manifestoId, members: [one, two] };
}
