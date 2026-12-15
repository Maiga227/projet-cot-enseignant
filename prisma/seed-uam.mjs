/**
 * Jeu de démonstration UNIVERSITE_LMD (UAM/FAST) — SÉPARÉ du jeu école.
 * Ne jamais l'insérer dans la base école : ce script ne tourne que si
 * PROFIL_ETABLISSEMENT=UNIVERSITE_LMD (voir seed.mjs). Il purge ses propres
 * lignes (profilDonnees=UNIVERSITE_LMD) puis crée son étudiant et ses modules.
 * Étudiant : Licence 2 MPI, semestre 3. Modules UE avec ECUE, un DEF explicite
 * et une ligne en attente NORMAL (jamais DEF déduit).
 */
import { randomBytes, scryptSync } from "node:crypto";
function hashPassword(p){const salt=randomBytes(16).toString("hex");return `${salt}:${scryptSync(p,salt,64).toString("hex")}`;}
export async function seedUAM(db){
  const YEAR="2026/2027";
  const pub=new Date("2026-12-05T10:00:00Z");
  // Purge ciblée précédente UAM uniquement.
  const old=await db.student.findMany({where:{profilDonnees:"UNIVERSITE_LMD"},select:{id:true}});
  const ids=old.map(x=>x.id);
  if(ids.length){
    await db.grade.deleteMany({where:{studentId:{in:ids}}});
    await db.notification.deleteMany({where:{studentId:{in:ids}}});
    await db.documentRequest.deleteMany({where:{studentId:{in:ids}}});
    await db.student.deleteMany({where:{id:{in:ids}}});
  }
  await db.grade.deleteMany({where:{course:{code:{startsWith:"MAT3"}}}}).catch(()=>{});
  const stu=await db.student.create({data:{
    studentNumber:"2403101", firstName:"Aminata", lastName:"Diop",
    email:"aminata.diop@uam.edu.ne", passwordHash:hashPassword("SchoolApp2026"),
    program:"FAST — Licence 2 MPI", level:"Licence 2", group:"Groupe MPI-2",
    enrollmentStatus:"INSCRIT", startYear:"2024", profilDonnees:"UNIVERSITE_LMD",
  }});
  const C=(code,title,credits,desc)=>db.course.create({data:{code,title,teacher:"Équipe pédagogique",credits,semester:"S3",year:YEAR,description:desc||title}});
  const mat1=await C("MAT3011","Suites et séries",3,"Limites, séries numériques.");
  const mat2=await C("MAT3012","Intégrales généralisées",3,"Intégrales multiples.");
  const mat3=await C("MAT3013","Séries de fonctions",3,"Convergence uniforme.");
  const chm=await C("CHM3011","Chimie organique",5,"Liaisons et mécanismes.");
  const phy=await C("PHY3011","Mécanique du point",6,"Cinématique et dynamique.");
  const inf=await C("INF302","Algorithmique et programmation",6,"Algorithmique, structures de données.");
  const geo=await C("ANG301","Anglais scientifique",3,"Lecture et rédaction scientifique.");
  const att=await C("STA3011","Statistiques descriptives",3,"En attente de publication (NORMAL).");
  await db.grade.createMany({data:[
    {studentId:stu.id,courseId:mat1.id,cc:16,tp:16,value:16,coefficient:2,credits:3,semester:"S3",year:YEAR,publishedAt:pub},
    {studentId:stu.id,courseId:mat2.id,cc:12,tp:12,value:12,coefficient:1,credits:3,semester:"S3",year:YEAR,publishedAt:pub},
    {studentId:stu.id,courseId:mat3.id,cc:8,tp:8,value:8,coefficient:1,credits:3,semester:"S3",year:YEAR,publishedAt:pub},
    {studentId:stu.id,courseId:chm.id,cc:null,tp:null,value:null,coefficient:1,credits:5,semester:"S3",year:YEAR,publishedAt:pub,statutDefaillance:"DEFAILLANT",motifDefaillance:"Absence à l'examen",sourceDefaillance:"EXAMEN_ABSENT"},
    {studentId:stu.id,courseId:phy.id,cc:11,tp:12,value:10.5,coefficient:3,credits:6,semester:"S3",year:YEAR,publishedAt:pub},
    {studentId:stu.id,courseId:inf.id,cc:14,tp:15,value:16,coefficient:3,credits:6,semester:"S3",year:YEAR,publishedAt:pub},
    {studentId:stu.id,courseId:geo.id,cc:13,tp:null,value:14,coefficient:1,credits:3,semester:"S3",year:YEAR,publishedAt:pub},
    {studentId:stu.id,courseId:att.id,cc:null,tp:null,value:null,coefficient:1,credits:3,semester:"S3",year:YEAR,publishedAt:pub,statutDefaillance:"NORMAL"},
  ]});
  await db.documentRequest.create({data:{reference:"DOC-UAM-201",studentId:stu.id,type:"RELEVE_NOTES",period:`${YEAR} • Semestre 3`,academicYear:YEAR,scope:"SEMESTRE",semesterCode:"S3",status:"DISPONIBLE",serialNumber:"SA-2026-UAM-201",createdAt:new Date("2026-12-10T09:00:00Z"),processedAt:new Date("2026-12-10T09:05:00Z"),deliveredAt:new Date("2026-12-10T09:05:00Z")}});
  await db.documentRequest.create({data:{reference:"DOC-UAM-202",studentId:stu.id,type:"ATTESTATION_INSCRIPTION",period:YEAR,academicYear:YEAR,status:"DISPONIBLE",serialNumber:"SA-2026-UAM-202",createdAt:new Date("2026-11-28T09:00:00Z"),processedAt:new Date("2026-11-28T09:05:00Z"),deliveredAt:new Date("2026-11-28T09:05:00Z")}});
  console.log("Seed UAM OK:", stu.studentNumber);
  return stu;
}
