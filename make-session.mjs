import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";
const prisma = new PrismaClient();
const teacher = await prisma.teacher.findFirst({ where: { teacherNumber: "ENS240001" } });
const token = crypto.randomBytes(32).toString("base64url");
const hash = crypto.createHash("sha256").update(token).digest("hex");
await prisma.teacherSession.create({
  data: { teacherId: teacher.id, tokenHash: hash, expiresAt: new Date(Date.now() + 8*60*60*1000) },
});
console.log("TOKEN=" + token);
await prisma.$disconnect();
