/* eslint-disable no-console */
import "dotenv/config";
import mongoose from "mongoose";
import { getEnv } from "../lib/env";
import { Node, Edge, RabbitHole, Source, Discovery } from "../models";
import { slugify } from "../lib/utils/slug";
import type { NodeType } from "../models/Node";

interface SeedNode {
  key: string;
  title: string;
  type: NodeType;
  summary?: string;
  parent?: string;
  relationship?: string;
  x: number;
  y: number;
}

const SEED_NODES: SeedNode[] = [
  { key: "q", title: "Why did Yugoslavia collapse?", type: "question", x: 0, y: 0 },
  { key: "yugoslavia", title: "Yugoslavia", type: "concept", parent: "q", relationship: "led to", x: 260, y: -40, summary: "A socialist federation of six republics in the Balkans, 1945–1992." },
  { key: "tito", title: "Josip Broz Tito", type: "person", parent: "yugoslavia", relationship: "led to", x: 520, y: -140, summary: "President of Yugoslavia from 1953 until his death in 1980." },
  { key: "titoism", title: "Titoism", type: "theory", parent: "tito", relationship: "related to", x: 780, y: -220, summary: "A form of communism distinct from Soviet Stalinism, emphasising self-management." },
  { key: "nam", title: "Non-Aligned Movement", type: "organization", parent: "tito", relationship: "inspired", x: 780, y: -60, summary: "Founded in 1961; countries not formally aligned with either NATO or the Warsaw Pact." },
  { key: "deathoftito", title: "Death of Tito", type: "event", parent: "tito", relationship: "led to", x: 520, y: 20, summary: "May 4, 1980 — left a power vacuum in Yugoslav federal leadership." },
  { key: "ethnicnationalism", title: "Ethnic nationalism", type: "concept", parent: "deathoftito", relationship: "caused by", x: 780, y: 100, summary: "Resurgence of nationalist sentiment among Yugoslavia's constituent republics." },
  { key: "milosevic", title: "Slobodan Milošević", type: "person", parent: "ethnicnationalism", relationship: "associated with", x: 1040, y: 40, summary: "Serbian political leader whose rise coincided with the escalation of nationalist tensions." },
  { key: "bosnianwar", title: "Bosnian War", type: "event", parent: "ethnicnationalism", relationship: "led to", x: 1040, y: 180, summary: "1992–1995 conflict following Bosnia and Herzegovina's declaration of independence." },
  { key: "srebrenica", title: "Srebrenica", type: "place", parent: "bosnianwar", relationship: "occurred during", x: 1300, y: 140, summary: "Site of the July 1995 massacre, the worst atrocity in Europe since WWII." },
  { key: "nato", title: "NATO", type: "organization", parent: "bosnianwar", relationship: "influenced", x: 1300, y: 280, summary: "Conducted air campaigns during the Bosnian War and later the Kosovo War." },
  { key: "dayton", title: "Dayton Agreement", type: "event", parent: "bosnianwar", relationship: "led to", x: 1040, y: 320, summary: "The 1995 peace agreement that ended the Bosnian War." },
  { key: "coldwar", title: "Cold War", type: "event", parent: "yugoslavia", relationship: "occurred during", x: 260, y: 160, summary: "Yugoslavia occupied a unique position — socialist, but non-aligned with the USSR." },
  { key: "kosovo", title: "Kosovo War", type: "event", parent: "milosevic", relationship: "led to", x: 1300, y: 20, summary: "1998–1999 conflict between Yugoslav forces and Kosovo Albanian separatists." },
];

async function main() {
  const { MONGODB_URI } = getEnv();
  await mongoose.connect(MONGODB_URI);
  console.log("Connected. Seeding...");

  await Promise.all([
    Node.deleteMany({}),
    Edge.deleteMany({}),
    RabbitHole.deleteMany({}),
    Source.deleteMany({}),
    Discovery.deleteMany({}),
  ]);

  const hole = await RabbitHole.create({
    title: "Fall of Yugoslavia",
    slug: "fall-of-yugoslavia",
    startingQuestion: "Why did Yugoslavia collapse?",
    description:
      "Tracing the breakup of Yugoslavia from Tito's death through the wars of the 1990s.",
    accent: "ember",
    status: "exploring",
    tags: ["history", "balkans", "20th-century"],
  });

  const idByKey = new Map<string, mongoose.Types.ObjectId>();

  for (const n of SEED_NODES) {
    const doc = await Node.create({
      title: n.title,
      slug: slugify(n.title),
      type: n.type,
      summary: n.summary,
      position: { x: n.x, y: n.y },
      rabbitHoles: [hole._id],
    });
    idByKey.set(n.key, doc._id as mongoose.Types.ObjectId);

    hole.explorationPath.push({
      node: doc._id as mongoose.Types.ObjectId,
      visitedAt: new Date(Date.now() - (SEED_NODES.length - SEED_NODES.indexOf(n)) * 86400000),
    } as never);
  }
  await hole.save();

  for (const n of SEED_NODES) {
    if (!n.parent) continue;
    await Edge.create({
      source: idByKey.get(n.parent),
      target: idByKey.get(n.key),
      relationship: n.relationship ?? "related to",
      rabbitHoles: [hole._id],
    });
  }

  const titoNode = idByKey.get("tito")!;
  await Node.findByIdAndUpdate(titoNode, {
    $push: {
      questions: [
        { text: "Why did Yugoslavia remain stable under Tito?", status: "answered", createdAt: new Date() },
        { text: "What exactly was Titoism?", status: "partial", createdAt: new Date() },
        { text: "Why did ethnic tensions increase after his death?", status: "unanswered", createdAt: new Date() },
      ],
    },
  });

  const discovery = await Discovery.create({
    text: "Yugoslavia was not part of the Warsaw Pact — it charted its own non-aligned path throughout the Cold War.",
    node: idByKey.get("yugoslavia"),
    rabbitHoles: [hole._id],
  });
  await Node.findByIdAndUpdate(idByKey.get("yugoslavia"), {
    $push: { discoveryRefs: { discovery: discovery._id, addedAt: new Date() } },
  });

  const source = await Source.create({
    title: "Yugoslavia — Encyclopaedia Britannica",
    url: "https://www.britannica.com/place/Yugoslavia-former-federated-nation-1929-2003",
    type: "website",
    hostname: "britannica.com",
    nodes: [idByKey.get("yugoslavia")],
  });
  await Node.findByIdAndUpdate(idByKey.get("yugoslavia"), {
    $push: { sourceRefs: { source: source._id, addedAt: new Date() } },
  });

  console.log(`Seeded ${SEED_NODES.length} nodes, ${SEED_NODES.length - 1} edges, 1 Rabbit Hole.`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
