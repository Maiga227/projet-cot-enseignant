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
    await db.convocation.deleteMany({where:{studentId:{in:ids}}});
    await db.sanction.deleteMany({where:{studentId:{in:ids}}});
    await db.absence.deleteMany({where:{studentId:{in:ids}}});
    await db.compteurAbsence.deleteMany({where:{studentId:{in:ids}}});
    await db.student.deleteMany({where:{id:{in:ids}}});
  }
  await db.grade.deleteMany({where:{course:{code:{startsWith:"MAT3"}}}}).catch(()=>{});
  // Cours de démo déjà présents : on les purge avant recréation (idempotent).
  const codesDemo=["MAT3011","MAT3012","MAT3013","MAT3014","CHM3011","PHY3011","INF302","ANG301","STA3011","MAT1011","MAT1012","MAT2011","MAT2012"];
  await db.supportItem.deleteMany(); // support de cours de démonstration (même arborescence)
  await db.scheduleSlot.deleteMany(); // emploi du temps de démonstration
  await db.classementValide.deleteMany();
  await db.filiere.deleteMany();
  await db.campagne.deleteMany();
  await db.announcement.deleteMany({where:{program:"FAST — Licence 2 MPI"}});
  await db.grade.deleteMany({where:{course:{code:{in:codesDemo}}}}).catch(()=>{});
  await db.course.deleteMany({where:{code:{in:codesDemo}}}).catch(()=>{});
  // Comptes enseignants fictifs dédiés aux tests navigateur de l'espace enseignant.
  // Ils sont purgés/recréés uniquement dans le jeu UNIVERSITE_LMD de démonstration.
  const oldTeachers=await db.teacher.findMany({where:{profileDonnees:"UNIVERSITE_LMD"},select:{id:true}});
  const oldTeacherIds=oldTeachers.map(x=>x.id);
  if(oldTeacherIds.length){
    await db.teacherSession.deleteMany({where:{teacherId:{in:oldTeacherIds}}});
    await db.teacher.deleteMany({where:{id:{in:oldTeacherIds}}});
  }
  await db.teacher.createMany({data:[
    {teacherNumber:"ENS240001",firstName:"Moussa",lastName:"Garba",email:"moussa.garba@uam.test",passwordHash:hashPassword("TeacherDemo2026!"),roleCode:"ENSEIGNANT",gradeCode:"PROFESSEUR_TITULAIRE",accountStatus:"ACTIF",profileDonnees:"UNIVERSITE_LMD"},
    {teacherNumber:"ENS240002",firstName:"Aïssata",lastName:"Mahamadou",email:"aissata.mahamadou@uam.test",passwordHash:hashPassword("TeacherDemo2026!"),roleCode:"ENSEIGNANT",gradeCode:null,accountStatus:"ACTIF",profileDonnees:"UNIVERSITE_LMD"},
    {teacherNumber:"ENS240003",firstName:"Oumarou",lastName:"Seyni",email:"oumarou.seyni@uam.test",passwordHash:hashPassword("TeacherDemo2026!"),roleCode:"ENSEIGNANT",gradeCode:null,accountStatus:"ACTIF",profileDonnees:"UNIVERSITE_LMD"}
  ]});
  const teacher1=await db.teacher.findUnique({where:{teacherNumber:"ENS240001"}});
  const teacher2=await db.teacher.findUnique({where:{teacherNumber:"ENS240002"}});
  const teacher3=await db.teacher.findUnique({where:{teacherNumber:"ENS240003"}});
  // Groupe MPI-2 : huit etudiants de demonstration (__NOUVEAU__) — noms composes
  // sur deux ou trois mots (retour a la ligne dans Nom/Prenom), prenoms longs
  // composes, pour eprouver les tableaux enseignants. 2403101 : le nom est
  // « Hamid Garba », le prenom « Aminata ».
  const groupeMPI2=[
    {studentNumber:"ETU2400001",firstName:"Aminata",lastName:"Hamid Garba"},
    {studentNumber:"ETU2400002",firstName:"Mariamou",lastName:"Bâchir Souleymane"},
    {studentNumber:"ETU2400003",firstName:"Abdou Razack",lastName:"Maïga"},
    {studentNumber:"ETU2400004",firstName:"Fatimata Zahra",lastName:"Alzouma Garba"},
    {studentNumber:"ETU2400005",firstName:"Issoufou",lastName:"Hamidou Garba Souleymane"},
    {studentNumber:"ETU2400006",firstName:"Aminatou Ramatou",lastName:"Diop"},
    {studentNumber:"ETU2400007",firstName:"Segga",lastName:"Ousseini Abdoulaye"},
    {studentNumber:"ETU2400008",firstName:"Rahila",lastName:"Garba Chatta"},
  ];
  let stu=null;
  for(const demo of groupeMPI2){
    const cree=await db.student.create({data:{
      studentNumber:demo.studentNumber, firstName:demo.firstName, lastName:demo.lastName,
      email:demo.studentNumber==="ETU2400001"?"aminata.diop@uam.edu.ne":`${demo.studentNumber.toLowerCase()}@uam.test`, passwordHash:hashPassword("SchoolApp2026"),
      program:"FAST — Licence 2 MPI", level:"Licence 2", group:"Groupe MPI-2",
      enrollmentStatus:"INSCRIT", startYear:"2024", profilDonnees:"UNIVERSITE_LMD",
    }});
    if(!stu) stu=cree;
  }
  const stu2=await db.student.create({data:{
    studentNumber:"ETU2400009", firstName:"Ibrahim", lastName:"Issoufou",
    email:"ibrahim.issoufou@uam.test", passwordHash:hashPassword("SchoolApp2026"),
    program:"FAST — Licence 2 MPI", level:"Licence 2", group:"Groupe MPI-2B",
    enrollmentStatus:"INSCRIT", startYear:"2024", profilDonnees:"UNIVERSITE_LMD",
  }});
  const C=(code,title,credits,desc)=>db.course.create({data:{code,title,teacher:"Équipe pédagogique",credits,semester:"S3",year:YEAR,description:desc||title}});
  const mat1=await C("MAT3011","Suites et séries",3,"Limites, séries numériques.");
  const mat2=await C("MAT3012","Intégrales généralisées",3,"Intégrales multiples.");
  const mat3=await C("MAT3013","Séries de fonctions",3,"Convergence uniforme.");
  // Matière partagée pour l'exemple « Support de cours » : trois enseignants
  // (CM, TD, TP) sur une seule racine, groupe MPI-2 (étudiants inscrits).
  const mat4=await C("MAT3014","Algèbre linéaire",3,"Espaces vectoriels, applications linéaires et matrices.");
  const chm=await C("CHM3011","Chimie organique",5,"Liaisons et mécanismes.");
  const phy=await C("PHY3011","Mécanique du point",6,"Cinématique et dynamique.");
  const inf=await C("INF302","Algorithmique et programmation",6,"Algorithmique, structures de données.");
  const geo=await C("ANG301","Anglais scientifique",3,"Lecture et rédaction scientifique.");
  const att=await C("STA3011","Statistiques descriptives",3,"En attente de publication (NORMAL).");
  // Année antérieure (2025/2026) : historique de démonstration (semestres S1 et S2).
  const Cpast=(code,title,credits,semester,desc)=>db.course.create({data:{code,title,teacher:"Équipe pédagogique",credits,semester,year:"2025/2026",description:desc||title}});
  const p1=await Cpast("MAT1011","Analyse élémentaire",4,"S1","Limites, continuité, dérivabilité.");
  const p2=await Cpast("MAT1012","Algèbre élémentaire",3,"S1","Matrices et systèmes linéaires.");
  const p3=await Cpast("MAT2011","Probabilités",4,"S2","Variables aléatoires et lois usuelles.");
  const p4=await Cpast("MAT2012","Mathématiques discrètes",3,"S2","Graphes et combinatoire.");
  // Affectations de démonstration : deux enseignants, deux groupes distincts.
  // Le groupe reprend temporairement Student.group ; le référentiel central
  // fournira un identifiant de groupe canonique et une granularité définitive.
  await db.teachingAssignment.createMany({data:[
    {teacherId:teacher1.id,courseId:mat1.id,groupCode:"Groupe MPI-2",modality:"TD",responsibility:"ENSEIGNANT_TD",academicYear:YEAR,semester:"S3",permissionCodes:'["ASSIGNMENT_READ","STUDENT_LIST_READ"]',evaluationScopes:'[]'},
    {teacherId:teacher1.id,courseId:mat2.id,groupCode:"Groupe MPI-2",modality:"CM",responsibility:"ENSEIGNANT_CM",academicYear:YEAR,semester:"S3",permissionCodes:'["ASSIGNMENT_READ","STUDENT_LIST_READ"]',evaluationScopes:'[]'},
    {teacherId:teacher2.id,courseId:mat3.id,groupCode:"Groupe MPI-2B",modality:"TP",responsibility:"ENSEIGNANT_TP",academicYear:YEAR,semester:"S3",permissionCodes:'["ASSIGNMENT_READ","STUDENT_LIST_READ"]',evaluationScopes:'[]'},
    {teacherId:teacher2.id,courseId:phy.id,groupCode:"Groupe MPI-2B",modality:"TD",responsibility:"ENSEIGNANT_TD",academicYear:YEAR,semester:"S3",permissionCodes:'["ASSIGNMENT_READ","STUDENT_LIST_READ"]',evaluationScopes:'[]'},
    {teacherId:teacher1.id,courseId:mat4.id,groupCode:"Groupe MPI-2",modality:"CM",responsibility:"ENSEIGNANT_CM",academicYear:YEAR,semester:"S3",permissionCodes:'["ASSIGNMENT_READ","STUDENT_LIST_READ"]',evaluationScopes:'[]'},
    {teacherId:teacher2.id,courseId:mat4.id,groupCode:"Groupe MPI-2",modality:"TD",responsibility:"ENSEIGNANT_TD",academicYear:YEAR,semester:"S3",permissionCodes:'["ASSIGNMENT_READ","STUDENT_LIST_READ"]',evaluationScopes:'[]'},
    {teacherId:teacher3.id,courseId:mat4.id,groupCode:"Groupe MPI-2",modality:"TP",responsibility:"ENSEIGNANT_TP",academicYear:YEAR,semester:"S3",permissionCodes:'["ASSIGNMENT_READ","STUDENT_LIST_READ"]',evaluationScopes:'[]'},
  ]});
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
  // Convocations & sanctions LMD d'exemple (étape 4) : références SAN-xxx /
  // CONV-xxx « officielles » de la scolarité (jamais autoFromAbsences: en LMD
  // la convocation ne part pas automatiquement au seuil d'absences).
  await db.sanction.create({data:{studentId:stu.id,date:new Date("2026-12-11T10:00:00Z"),motif:"Absences non justifiées — TP Séries de fonctions (MAT3013)",reference:"SAN-001",decision:"Note 0/20 à la séance de TP",status:"Active",detailedMotif:"Absence non justifiée en TP (tolérance 0). Conséquence appliquée par la politique d'absences LMD.",startDate:new Date("2026-12-11T00:00:00Z"),appealDelay:"Recours auprès de la scolarité sous 15 jours"}});
  await db.convocation.create({data:{studentId:stu.id,date:new Date("2026-12-18T10:00:00Z"),location:"Scolarité, FAST",object:"Convocation de la scolarité — justification",reference:"CONV-123",status:"Programmée",origin:"Décision de la scolarité",convenedBy:"Scolarité",notifiedAt:new Date("2026-12-13T09:00:00Z"),deadline:new Date("2026-12-16T10:00:00Z"),autoFromAbsences:false}});
  // Absences LMD de démonstration (compteurs précalculés étape 1) :
  // MAT3011/TD 1 sur tolérance 3 (JAUNE) ; MAT3012/TD 3 sur tolérance 3
  // (ORANGE, dernière tolérée) ; MAT3013/TP 1 sur tolérance 0 (ROUGE, note 0
  // séance) ; CHM3011/CC 1 en attente, délai 48 h dépassé (ROUGE présentation,
  // délai dépassé). CM volontairement absent : non suivi, jamais affiché.
  const absencesDemo=[
    [mat1,"MAT3011","TD","NON_JUSTIFIEE","2026-12-12T08:00:00Z"],
    [mat2,"MAT3012","TD","NON_JUSTIFIEE","2026-12-08T08:00:00Z"],
    [mat2,"MAT3012","TD","NON_JUSTIFIEE","2026-12-10T08:00:00Z"],
    [mat2,"MAT3012","TD","NON_JUSTIFIEE","2026-12-13T08:00:00Z"],
    [mat3,"MAT3013","TP","NON_JUSTIFIEE","2026-12-11T08:00:00Z"],
    [chm,"CHM3011","CC","EN_ATTENTE","2026-12-01T08:00:00Z"],
  ];
  for(const [course,ecueCode,modalite,statutLmd,enregistreeLe] of absencesDemo){
    await db.absence.create({data:{studentId:stu.id,courseCode:course.code,ecueCode,modalite,statutLmd,enregistreeLe:new Date(enregistreeLe),date:new Date(enregistreeLe),start:"08:00",end:"10:00",kind:modalite,justified:statutLmd==="JUSTIFIEE",pending:statutLmd==="EN_ATTENTE"}});
  }
  // Emploi du temps de démonstration : semaine 12 (14–19 déc. 2026), groupe MPI-2.
  await db.scheduleSlot.createMany({data:[
    {courseId:mat1.id,week:12,day:1,start:"08:00",end:"10:00",kind:"CM",room:"Amphi 1",teacher:"M. Moussa Garba",group:"Groupe MPI-2",semester:"S3",year:YEAR},
    {courseId:mat1.id,week:12,day:1,start:"10:00",end:"12:00",kind:"TD",room:"B 204",teacher:"Mme Aïssata Mahamadou",group:"Groupe MPI-2",semester:"S3",year:YEAR},
    {courseId:chm.id,week:12,day:2,start:"08:00",end:"10:00",kind:"CM",room:"Amphi 1",teacher:"M. Oumarou Seyni",group:"Groupe MPI-2",semester:"S3",year:YEAR},
    {courseId:mat2.id,week:12,day:3,start:"08:00",end:"10:00",kind:"TD",room:"B 204",teacher:"M. Moussa Garba",group:"Groupe MPI-2",semester:"S3",year:YEAR},
    {courseId:inf.id,week:12,day:3,start:"10:00",end:"12:00",kind:"TP",room:"Salle info 2",teacher:"Mme Aïssata Mahamadou",group:"Groupe MPI-2",semester:"S3",year:YEAR},
    {courseId:phy.id,week:12,day:4,start:"08:00",end:"10:00",kind:"CM",room:"Amphi 2",teacher:"M. Moussa Garba",group:"Groupe MPI-2",semester:"S3",year:YEAR},
    {courseId:mat4.id,week:12,day:4,start:"14:00",end:"16:00",kind:"TD",room:"A 203",teacher:"Mme Aïssata Mahamadou",group:"Groupe MPI-2",semester:"S3",year:YEAR},
    {courseId:geo.id,week:12,day:5,start:"08:00",end:"10:00",kind:"CM",room:"A 110",teacher:"M. Oumarou Seyni",group:"Groupe MPI-2",semester:"S3",year:YEAR},
    {courseId:mat3.id,week:12,day:5,start:"10:00",end:"12:00",kind:"TP",room:"Salle info 1",teacher:"Mme Aïssata Mahamadou",group:"Groupe MPI-2",semester:"S3",year:YEAR},
    {courseId:mat1.id,week:11,day:1,start:"08:00",end:"10:00",kind:"CM",room:"Amphi 1",teacher:"M. Moussa Garba",group:"Groupe MPI-2",semester:"S3",year:YEAR},
    {courseId:mat2.id,week:11,day:3,start:"08:00",end:"10:00",kind:"TD",room:"B 204",teacher:"M. Moussa Garba",group:"Groupe MPI-2",semester:"S3",year:YEAR},
    {courseId:phy.id,week:13,day:4,start:"08:00",end:"10:00",kind:"CM",room:"Amphi 2",teacher:"M. Moussa Garba",group:"Groupe MPI-2",semester:"S3",year:YEAR},
  ]});
  // Historique 2025/2026 : notes publiées des deux semestres (S1 validé, S2 non validé).
  const pubOld=new Date("2026-07-10T10:00:00Z");
  await db.grade.createMany({data:[
    {studentId:stu.id,courseId:p1.id,cc:15,tp:null,value:14,coefficient:2,credits:4,semester:"S1",year:"2025/2026",publishedAt:pubOld},
    {studentId:stu.id,courseId:p2.id,cc:12,tp:null,value:11,coefficient:1,credits:3,semester:"S1",year:"2025/2026",publishedAt:pubOld},
    {studentId:stu.id,courseId:p3.id,cc:9,tp:null,value:9,coefficient:2,credits:4,semester:"S2",year:"2025/2026",publishedAt:pubOld},
    {studentId:stu.id,courseId:p4.id,cc:8,tp:null,value:8,coefficient:1,credits:3,semester:"S2",year:"2025/2026",publishedAt:pubOld},
  ]});
  // Annonces de démonstration ciblées sur le programme de l'étudiant.
  const annoncesUAM=[
    {title:"Fermeture du secrétariat pour les fêtes",body:"Le secrétariat de la FAST sera fermé du 20 décembre 2026 au 5 janvier 2027. Les demandes en ligne restent ouvertes.\n\nPour toute urgence, écrivez à la scolarité.",category:"URGENT",attachmentName:"Avis_fermeture_secretariat.pdf",attachmentSize:120,actionLabel:"Voir mes demandes",actionUrl:"/documents",publishedAt:new Date("2026-12-17T08:00:00Z")},
    {title:"Calendrier des examens du semestre 3",body:"Les examens du semestre 3 se dérouleront du 12 au 17 janvier 2027. Le planning détaillé par salle sera publié la semaine prochaine.",category:"EXAMENS",publishedAt:new Date("2026-12-15T08:00:00Z")},
    {title:"Publication des notes du semestre 3",body:"Les notes sont publiées au fur et à mesure par les enseignants. Vérifiez votre espace chaque semaine.",category:"INFORMATION",publishedAt:new Date("2026-12-10T08:00:00Z")},
    {title:"Séance de rattrapage — Séries de fonctions",body:"Une séance de rattrapage du TP Séries de fonctions (MAT3013) aura lieu le mercredi 23 décembre à 10h00 en salle info 1.",category:"EXAMENS",publishedAt:new Date("2026-12-08T08:00:00Z")},
    {title:"Journée portes ouvertes de la FAST",body:"La faculté organise sa journée portes ouvertes le samedi 9 janvier 2027. Les étudiants sont invités à participer.",category:"INFORMATION",publishedAt:new Date("2026-12-01T08:00:00Z")},
  ].map(a=>({...a,program:"FAST — Licence 2 MPI"}));
  await db.announcement.createMany({data:annoncesUAM});
  // Choix de parcours : campagne ACTIVE (ouverte) pour la Licence 2.
  await db.campagne.create({data:{ouvertureLe:new Date("2026-12-08T08:00:00Z"),clotureLe:new Date("2026-12-31T23:59:00Z"),niveauxConcernes:"Licence 2",filieres:{create:[
    {nom:"Mathématiques et Applications",position:1},
    {nom:"Informatique",position:2},
    {nom:"Physique-Chimie",position:3},
    {nom:"Génie Civil",position:4},
    {nom:"Sciences de la Vie et de la Terre",position:5},
  ]}}});
  // Notifications de démonstration (cloche) : 5 non lues sur 10.
  await db.notification.createMany({data:[
    {studentId:stu.id,type:"NOTE",title:"Notes transmises à l'administration — Suites et séries",body:"M. Moussa Garba a transmis les notes de MAT3011 (Suites et séries) à l'administration. Elles seront publiées après contrôle de la scolarité.",link:"/notes?s=S3",targetSemester:"S3",important:false,dedupeKey:"uam-demo:note:mat3011",createdAt:new Date("2026-12-17T09:30:00Z")},
    {studentId:stu.id,type:"NOTE",title:"Notes transmises à l'administration — Algèbre linéaire",body:"Mme Aïssata Mahamadou a transmis les notes de MAT3014 (Algèbre linéaire) à l'administration. Elles seront publiées après contrôle de la scolarité.",link:"/notes?s=S3",targetSemester:"S3",important:false,dedupeKey:"uam-demo:note:mat3014",createdAt:new Date("2026-12-16T15:10:00Z")},
    {studentId:stu.id,type:"ANNONCE_URGENTE",title:"Annonce urgente : fermeture du secrétariat",body:"Le secrétariat de la FAST sera fermé du 20 décembre 2026 au 5 janvier 2027.",link:"/annonces",important:true,dedupeKey:"uam-demo:annonce:fermeture",createdAt:new Date("2026-12-17T08:05:00Z")},
    {studentId:stu.id,type:"CONVOCATION",title:"Convocation de la scolarité — justification",body:"18/12/2026 à 10:00 — Scolarité, FAST. Référence CONV-123.",link:"/sanctions",important:true,dedupeKey:"uam-demo:convocation:conv-123",createdAt:new Date("2026-12-13T09:05:00Z")},
    {studentId:stu.id,type:"CHOIX_FILIERE",title:"Choix de parcours : campagne ouverte",body:"Classez vos filières pour l'année prochaine jusqu'au 31 décembre 2026.",link:"/choix-filiere",important:false,dedupeKey:"uam-demo:choix:ouverture",createdAt:new Date("2026-12-08T08:05:00Z")},
    {studentId:stu.id,type:"DOCUMENT",title:"Relevé de notes disponible",body:"Votre relevé de notes du semestre 3 est prêt à télécharger depuis Documents.",link:"/documents",readAt:new Date("2026-12-10T10:00:00Z"),dedupeKey:"uam-demo:document:releve",createdAt:new Date("2026-12-10T09:06:00Z")},
    {studentId:stu.id,type:"SANCTION",title:"Sanction active — TP Séries de fonctions",body:"Absence non justifiée en TP (MAT3013) : note 0/20 à la séance. Consultez la décision et le délai de recours.",link:"/sanctions",readAt:new Date("2026-12-12T08:00:00Z"),dedupeKey:"uam-demo:sanction:san-001",createdAt:new Date("2026-12-11T10:05:00Z")},
    {studentId:stu.id,type:"ABSENCE",title:"Absence enregistrée — TD Intégrales généralisées",body:"Une absence non justifiée a été enregistrée le 13/12/2026. Déposez un justificatif si besoin.",link:"/absences",readAt:new Date("2026-12-14T08:00:00Z"),dedupeKey:"uam-demo:absence:mat3012",createdAt:new Date("2026-12-13T09:00:00Z")},
    {studentId:stu.id,type:"EMPLOI_DU_TEMPS",title:"Emploi du temps de la semaine 12 disponible",body:"Consultez les séances de la semaine du 14 au 19 décembre 2026.",link:"/emploi-du-temps",targetWeek:"12",readAt:new Date("2026-12-14T07:00:00Z"),dedupeKey:"uam-demo:edt:semaine-12",createdAt:new Date("2026-12-13T18:00:00Z")},
    {studentId:stu.id,type:"GENERAL",title:"Bienvenue sur U-Connect",body:"Retrouvez vos notes, absences, documents et annonces depuis le menu.",link:"/tableau-de-bord",readAt:new Date("2026-09-01T08:10:00Z"),dedupeKey:"uam-demo:bienvenue",createdAt:new Date("2026-09-01T08:00:00Z")},
  ]});
  await db.student.update({where:{id:stu.id},data:{unreadNotifs:5}});
  const compteursDemo=[
    {ecueCode:"MAT3011",codeModule:"MAT301",modalite:"TD",tolerance:3,nonJustifiees:1,comptees:1,enAttente:0,justifiees:0,refusees:0,consequence:null,defaillant:false,bloqueValidationMatiere:false,bloqueModule:false,bloqueCompensation:false,echeanceJustif:new Date("2026-12-15T08:00:00Z"),delaiDepasse:false,niveau:"JAUNE"},
    {ecueCode:"MAT3012",codeModule:"MAT301",modalite:"TD",tolerance:3,nonJustifiees:3,comptees:3,enAttente:0,justifiees:0,refusees:0,consequence:null,defaillant:false,bloqueValidationMatiere:false,bloqueModule:false,bloqueCompensation:false,echeanceJustif:new Date("2026-12-11T08:00:00Z"),delaiDepasse:true,niveau:"ORANGE"},
    {ecueCode:"MAT3013",codeModule:"MAT301",modalite:"TP",tolerance:0,nonJustifiees:1,comptees:1,enAttente:0,justifiees:0,refusees:0,consequence:"NOTE_ZERO_SEANCE",defaillant:false,bloqueValidationMatiere:false,bloqueModule:false,bloqueCompensation:false,echeanceJustif:new Date("2026-12-14T08:00:00Z"),delaiDepasse:true,niveau:"ROUGE"},
    {ecueCode:"CHM3011",codeModule:"CHM301",modalite:"CC",tolerance:0,nonJustifiees:0,comptees:0,enAttente:1,justifiees:0,refusees:0,consequence:null,defaillant:false,bloqueValidationMatiere:false,bloqueModule:false,bloqueCompensation:false,echeanceJustif:new Date("2026-12-03T08:00:00Z"),delaiDepasse:true,niveau:"ROUGE"},
  ];
  for(const c of compteursDemo) await db.compteurAbsence.create({data:{studentId:stu.id,...c}});
  console.log("Seed UAM OK:", stu.studentNumber);
  return stu;
}
