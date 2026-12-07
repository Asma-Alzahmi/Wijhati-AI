import fs from "fs";
import path from "path";

const dataDir = path.resolve(process.cwd(), "data");
const dbFile = path.join(dataDir, "db.json");

const emptyDb = {
  meta: {
    importedAt: null,
    sourceFile: null,
    nextIds: {
      users: 0,
      student_profiles: 0,
      saved_roadmaps: 0,
      jobs: 0,
      programs: 0,
      courses: 0,
    },
  },
  users: [],
  student_profiles: [],
  saved_roadmaps: [],
  programs: [],
  jobs: [],
  courses: [],
  job_courses: [],
};

function ensureDbFile() {
  fs.mkdirSync(dataDir, { recursive: true });

  if (!fs.existsSync(dbFile)) {
    fs.writeFileSync(dbFile, JSON.stringify(emptyDb, null, 2));
  }
}

function readDb() {
  ensureDbFile();
  return JSON.parse(fs.readFileSync(dbFile, "utf8"));
}

function writeDb(db) {
  ensureDbFile();
  fs.writeFileSync(dbFile, JSON.stringify(db, null, 2));
}

function nextId(db, tableName) {
  const current = Number(db.meta?.nextIds?.[tableName] || 0) + 1;
  db.meta.nextIds[tableName] = current;
  return current;
}

function sanitizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function nowIso() {
  return new Date().toISOString();
}

function normalizeProfilePayload(payload, userId, isDraft) {
  const currentTime = nowIso();

  return {
    university: payload.university || null,
    year_of_study: payload.yearOfStudy || null,
    gpa: payload.gpa === "" || payload.gpa === null || payload.gpa === undefined ? null : Number(payload.gpa),
    major: payload.major || null,
    current_rol: payload.currentRole || null,
    technical_skills: Array.isArray(payload.technicalSkills) ? payload.technicalSkills : [],
    soft_skills: Array.isArray(payload.softSkills) ? payload.softSkills : [],
    tools: Array.isArray(payload.tools) ? payload.tools : [],
    certifications: Array.isArray(payload.certifications) ? payload.certifications : [],
    study_budget: payload.studyBudget || null,
    scholarship_needed: payload.scholarshipNeeded || null,
    expected_salary: payload.expectedSalary || null,
    timeline: payload.timeline || null,
    preferred_location: payload.preferredLocation || null,
    preferred_field: payload.preferredField || null,
    future_goals: payload.futureGoals || null,
    personality_answers: payload.personalityAnswers || null,
    user_id: userId,
    is_draft: isDraft,
    last_completed_step: Number.isInteger(payload.lastCompletedStep)
      ? payload.lastCompletedStep
      : isDraft
        ? 0
        : 4,
    updated_at: currentTime,
  };
}

export function getHealthSummary() {
  const db = readDb();
  return {
    users: db.users.length,
    studentProfiles: db.student_profiles.length,
    savedRoadmaps: db.saved_roadmaps.length,
    jobs: db.jobs.length,
    programs: db.programs.length,
    courses: db.courses.length,
  };
}

export function findUserByEmail(email) {
  const db = readDb();
  const normalizedEmail = sanitizeEmail(email);
  return db.users.find((user) => sanitizeEmail(user.email) === normalizedEmail) || null;
}

export function createUser({ email, passwordHash, role, name }) {
  const db = readDb();
  const normalizedEmail = sanitizeEmail(email);

  if (db.users.some((user) => sanitizeEmail(user.email) === normalizedEmail)) {
    return null;
  }

  const user = {
    id: nextId(db, "users"),
    email: normalizedEmail,
    password_hash: passwordHash,
    role: role || "user",
    created_at: nowIso(),
    name: name || "",
  };

  db.users.push(user);
  writeDb(db);

  return user;
}

export function getLatestProfile(userId, isDraft) {
  const db = readDb();

  return (
    db.student_profiles
      .filter((profile) => profile.user_id === userId && profile.is_draft === isDraft)
      .sort((a, b) => {
        const timeDiff = new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime();
        return timeDiff || b.id - a.id;
      })[0] || null
  );
}

export function saveDraftProfile(userId, payload) {
  const db = readDb();
  const existing = db.student_profiles
    .filter((profile) => profile.user_id === userId && profile.is_draft === true)
    .sort((a, b) => b.id - a.id)[0];

  const profileData = normalizeProfilePayload(payload, userId, true);

  if (existing) {
    Object.assign(existing, profileData);
    writeDb(db);
    return { id: existing.id, mode: "updated" };
  }

  const profile = {
    id: nextId(db, "student_profiles"),
    created_at: nowIso(),
    ...profileData,
  };

  db.student_profiles.push(profile);
  writeDb(db);
  return { id: profile.id, mode: "created" };
}

export function saveFinalProfile(userId, payload) {
  const db = readDb();
  const existingDraft = db.student_profiles
    .filter((profile) => profile.user_id === userId && profile.is_draft === true)
    .sort((a, b) => b.id - a.id)[0];

  const profileData = normalizeProfilePayload(payload, userId, false);

  if (existingDraft) {
    Object.assign(existingDraft, profileData);
    writeDb(db);
    return { id: existingDraft.id, mode: "draft-finalized" };
  }

  const profile = {
    id: nextId(db, "student_profiles"),
    created_at: nowIso(),
    ...profileData,
  };

  db.student_profiles.push(profile);
  writeDb(db);
  return { id: profile.id, mode: "created-final" };
}

export function getSavedRoadmaps(userId) {
  const db = readDb();

  return db.saved_roadmaps
    .filter((item) => item.user_id === userId)
    .sort((a, b) => {
      const timeDiff = new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      return timeDiff || b.id - a.id;
    });
}

export function createSavedRoadmap(userId, payload) {
  const db = readDb();
  const existing = db.saved_roadmaps.find(
    (item) =>
      item.user_id === userId &&
      item.roadmap_type === payload.roadmapType &&
      item.target_name === payload.targetName
  );

  if (existing) {
    return { error: "This roadmap is already saved." };
  }

  const userRoadmaps = db.saved_roadmaps.filter((item) => item.user_id === userId);
  if (userRoadmaps.length >= 3) {
    return {
      error: "You already have 3 saved roadmaps. Please delete one before saving a new roadmap.",
    };
  }

  const roadmap = {
    id: nextId(db, "saved_roadmaps"),
    user_id: userId,
    profile_id: payload.profileId || null,
    roadmap_type: payload.roadmapType,
    title: payload.title,
    target_name: payload.targetName,
    roadmap_data: payload.roadmapData,
    created_at: nowIso(),
  };

  db.saved_roadmaps.push(roadmap);
  writeDb(db);

  return { id: roadmap.id };
}

export function deleteSavedRoadmap(userId, roadmapId) {
  const db = readDb();
  const startLength = db.saved_roadmaps.length;

  db.saved_roadmaps = db.saved_roadmaps.filter(
    (item) => !(item.user_id === userId && item.id === roadmapId)
  );

  if (db.saved_roadmaps.length === startLength) {
    return false;
  }

  writeDb(db);
  return true;
}

export function getJobs() {
  return readDb().jobs;
}

export function getPrograms() {
  return readDb().programs;
}

export function getJobById(jobId) {
  return readDb().jobs.find((job) => job.id === jobId) || null;
}

export function getProgramById(programId) {
  return readDb().programs.find((program) => program.id === programId) || null;
}

export function getRelatedCoursesForJob(jobId) {
  const db = readDb();
  const courseIds = db.job_courses
    .filter((link) => link.job_id === jobId)
    .map((link) => link.course_id);

  return db.courses.filter((course) => courseIds.includes(course.id));
}
