import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { login, signup } from "./auth.js";
import { requireAuth } from "./middleware.js";
import {
  createSavedRoadmap,
  deleteSavedRoadmap,
  getHealthSummary,
  getJobById,
  getJobs,
  getLatestProfile,
  getProgramById,
  getPrograms,
  getRelatedCoursesForJob,
  getSavedRoadmaps,
  saveDraftProfile,
  saveFinalProfile,
} from "./jsonDb.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3.1:8b";

app.use(cors());
app.use(express.json({ limit: "2mb" }));

function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({ ok: false, error: "Forbidden" });
  }
  next();
}

app.get("/api/admin-test", requireAuth, requireAdmin, (req, res) => {
  res.json({ ok: true, message: "You are admin" });
});

app.get("/api/health", async (req, res) => {
  try {
    res.json({
      ok: true,
      mode: "json-storage",
      llm: {
        provider: "ollama",
        model: OLLAMA_MODEL,
        baseUrl: OLLAMA_BASE_URL,
      },
      stats: getHealthSummary(),
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

function normalizeText(value) {
  let text = String(value || "")
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const aliasMap = {
    cs: "computer science",
    se: "software engineering",
    it: "information technology",
    is: "information systems",
    ai: "artificial intelligence",
    ds: "data science",
    de: "data engineering",
    ml: "machine learning",
    nlp: "natural language processing",
    hci: "human computer interaction",
    iot: "internet of things",
    cv: "computer vision",
    qa: "quality assurance",
    ui: "user interface",
    ux: "user experience",
    pm: "project management",
    db: "database",
    dbms: "database management systems",
    uae: "united arab emirates",
    uaeu: "united arab emirates university",
    zu: "zayed university",
    ku: "khalifa university",
    adu: "abu dhabi university",
    uos: "university of sharjah",
    aus: "american university of sharjah",
    ud: "university of dubai",
    aubh: "al ain university",
    aau: "al ain university",
    au: "ajman university",
    cud: "canadian university dubai",
    mdx: "middlesex university dubai",
    buid: "the british university in dubai",
    rit: "rit dubai",
    uowd: "university of wollongong in dubai",
    hwud: "heriot watt university dubai",
    hbmsu: "hamdan bin mohammed smart university",
  };

  const words = text.split(" ").map((word) => aliasMap[word] || word);
  return words.join(" ").replace(/\s+/g, " ").trim();
}

function arrayToText(value) {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "string") return value;
  return "";
}

function tokenize(value) {
  return normalizeText(value)
    .split(" ")
    .map((token) => token.trim())
    .filter(Boolean);
}

function phraseSimilarity(textA, textB) {
  const aTokens = tokenize(textA);
  const bTokens = tokenize(textB);

  if (aTokens.length === 0 || bTokens.length === 0) return 0;

  const aSet = new Set(aTokens);
  const bSet = new Set(bTokens);
  let overlap = 0;

  for (const token of aSet) {
    if (bSet.has(token)) overlap += 1;
  }

  const jaccard = overlap / new Set([...aSet, ...bSet]).size;
  const coverage = overlap / Math.max(1, Math.min(aSet.size, bSet.size));

  return Number(Math.min(1, jaccard * 0.55 + coverage * 0.45).toFixed(4));
}

function toNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const numeric = Number(value);
  return Number.isNaN(numeric) ? null : numeric;
}

function getSalaryRange(expectedSalary) {
  const text = String(expectedSalary || "");

  if (text.includes("Below 10,000")) return { min: 0, max: 10000 };
  if (text.includes("10,000 - 15,000")) return { min: 10000, max: 15000 };
  if (text.includes("15,000 - 20,000")) return { min: 15000, max: 20000 };
  if (text.includes("20,000+")) return { min: 20000, max: null };

  return { min: null, max: null };
}

function inferExperienceBand(currentRole, yearOfStudy) {
  const role = normalizeText(currentRole);
  const year = normalizeText(yearOfStudy);

  if (
    role.includes("student") ||
    role.includes("intern") ||
    role.includes("trainee") ||
    role.includes("graduate") ||
    year.includes("foundation") ||
    year.includes("final") ||
    year.includes("graduate")
  ) {
    return "entry";
  }

  if (role.includes("junior")) return "junior";

  return "unknown";
}

function cityScore(userCity, jobCity) {
  const a = normalizeText(userCity);
  const b = normalizeText(jobCity);
  const uaeCities = [
    "abu dhabi",
    "dubai",
    "sharjah",
    "ajman",
    "umm al quwain",
    "ras al khaimah",
    "fujairah",
    "uae",
    "united arab emirates",
  ];

  if (!a || !b) return 0;
  if (a === b) return 1;

  const aIsUae = a === "uae" || a === "united arab emirates";
  const bIsUae = b === "uae" || b === "united arab emirates";

  if (aIsUae && uaeCities.includes(b)) return 1;
  if (bIsUae && uaeCities.includes(a)) return 1;

  return 0;
}

function salaryScore(expectedSalary, jobMinSalary, jobMaxSalary) {
  const { min, max } = getSalaryRange(expectedSalary);
  const jobMin = toNumber(jobMinSalary);
  const jobMax = toNumber(jobMaxSalary);

  if ((min === null && max === null) || (jobMin === null && jobMax === null)) return 0;

  if (min !== null && max !== null) {
    const overlap = !(jobMax < min || jobMin > max);
    if (overlap) return 1;

    const distance = Math.min(Math.abs(jobMin - max), Math.abs(jobMax - min));
    if (distance <= 2000) return 0.6;
    if (distance <= 5000) return 0.3;
    return 0;
  }

  if (min !== null && max === null) {
    if (jobMax !== null && jobMax >= min) return 1;
    if (jobMin !== null && jobMin >= min) return 1;
  }

  return 0;
}

function entryLevelScore(userBand, entryLevelValue, experienceLevelText) {
  const exp = normalizeText(experienceLevelText);

  if (entryLevelValue === true) {
    if (userBand === "entry") return 1;
    if (userBand === "junior") return 0.6;
    return 0.3;
  }

  if (userBand === "entry") {
    if (
      exp.includes("0 1") ||
      exp.includes("0 2") ||
      exp.includes("entry") ||
      exp.includes("intern") ||
      exp.includes("junior")
    ) {
      return 1;
    }

    if (exp.includes("1 3")) return 0.5;
    return 0;
  }

  if (userBand === "junior") {
    if (exp.includes("1 3") || exp.includes("junior")) return 1;
    return 0.5;
  }

  return 0.3;
}

function personalityScore(personalityAnswers, job) {
  const q1 = Number(personalityAnswers?.q1 || 3);
  const q2 = Number(personalityAnswers?.q2 || 3);
  const q3 = Number(personalityAnswers?.q3 || 3);
  const q4 = Number(personalityAnswers?.q4 || 3);
  const q7 = Number(personalityAnswers?.q7 || 3);

  const title = normalizeText(job.title);
  const field = normalizeText(job.field);
  const softSkills = normalizeText(arrayToText(job.soft_skills));
  const technicalSkills = normalizeText(arrayToText(job.technical_skills));

  let total = 0;
  let factors = 0;

  if (
    title.includes("engineer") ||
    title.includes("developer") ||
    title.includes("analyst") ||
    field.includes("software") ||
    field.includes("computer") ||
    field.includes("data") ||
    field.includes("artificial intelligence") ||
    field.includes("cyber") ||
    technicalSkills.includes("machine learning") ||
    technicalSkills.includes("programming") ||
    technicalSkills.includes("software development") ||
    technicalSkills.includes("data analysis")
  ) {
    total += q1 / 5;
    factors += 1;
  }

  if (
    softSkills.includes("teamwork") ||
    softSkills.includes("communication") ||
    softSkills.includes("client management") ||
    title.includes("support") ||
    title.includes("consultant") ||
    title.includes("designer")
  ) {
    total += q2 / 5;
    factors += 1;
  }

  if (
    title.includes("support") ||
    title.includes("tester") ||
    title.includes("qa") ||
    title.includes("administrator") ||
    field.includes("information technology") ||
    field.includes("information systems") ||
    field.includes("cybersecurity") ||
    technicalSkills.includes("software testing") ||
    technicalSkills.includes("database management")
  ) {
    total += q3 / 5;
    factors += 1;
  }

  if (
    softSkills.includes("leadership") ||
    softSkills.includes("decision making") ||
    softSkills.includes("project coordination") ||
    title.includes("lead") ||
    title.includes("manager") ||
    title.includes("consultant")
  ) {
    total += q4 / 5;
    factors += 1;
  }

  if (
    technicalSkills.includes("cloud computing") ||
    technicalSkills.includes("artificial intelligence") ||
    technicalSkills.includes("cybersecurity") ||
    technicalSkills.includes("data engineering") ||
    technicalSkills.includes("devops")
  ) {
    total += q7 / 5;
    factors += 1;
  }

  if (factors === 0) return 0.5;
  return total / factors;
}

function gpaScore(studentGpa, minimumGpa) {
  const student = toNumber(studentGpa);
  const required = toNumber(minimumGpa);

  if (student === null || required === null) return 0.4;
  if (student >= required) return 1;
  if (student >= required - 0.1) return 0.7;
  if (student >= required - 0.2) return 0.4;
  return 0;
}

function normalizeFeeText(value) {
  return String(value || "").toLowerCase().trim();
}

function extractNumbersFromText(value) {
  const matches = String(value || "").match(/[\d,.]+/g) || [];
  return matches
    .map((item) => Number(item.replace(/,/g, "")))
    .filter((num) => !Number.isNaN(num));
}

function budgetScholarshipScore(studyBudget, scholarshipNeeded, tuitionFeeText) {
  const budget = String(studyBudget || "");
  const scholarship = normalizeText(scholarshipNeeded);
  const feeText = normalizeFeeText(tuitionFeeText);

  if (!feeText) return 0.4;

  const hasFullScholarship =
    feeText.includes("100%") ||
    feeText.includes("full scholarship") ||
    feeText.includes("fully funded") ||
    feeText.includes("full coverage");

  const hasPartialScholarship =
    feeText.includes("partial scholarship") ||
    feeText.includes("partially funded") ||
    feeText.includes("50%") ||
    feeText.includes("scholarship available");

  if (scholarship === "yes") {
    if (hasFullScholarship) return 1;
    if (hasPartialScholarship) return 0.75;
  }

  if (scholarship === "maybe") {
    if (hasFullScholarship) return 1;
    if (hasPartialScholarship) return 0.8;
  }

  const numbers = extractNumbersFromText(feeText);
  const fee = numbers.length > 0 ? Math.min(...numbers) : null;

  if (fee === null) {
    if (scholarship === "yes" || scholarship === "maybe") return 0.3;
    return 0.4;
  }

  if (budget.includes("Below 50,000 AED")) {
    if (fee <= 50000) return 1;
    if (fee <= 70000) return 0.5;
    return 0.1;
  }

  if (budget.includes("50,000 - 100,000 AED")) {
    if (fee <= 100000) return 1;
    if (fee <= 120000) return 0.6;
    return 0.2;
  }

  if (budget.includes("100,000 - 200,000 AED")) {
    if (fee <= 200000) return 1;
    if (fee <= 230000) return 0.7;
    return 0.3;
  }

  if (budget.includes("200,000+ AED")) return 1;
  return 0.4;
}

function preferenceBonus(userValue, programValue) {
  const a = normalizeText(userValue);
  const b = normalizeText(programValue);

  if (!a || !b) return 0;
  return a === b ? 1 : 0;
}

function educationInterestScore(personalityAnswers) {
  const q5 = Number(personalityAnswers?.q5 || 3);
  const q6 = Number(personalityAnswers?.q6 || 3);
  const q7 = Number(personalityAnswers?.q7 || 3);
  return (q5 / 5 + q6 / 5 + q7 / 5) / 3;
}

function experiencePenalty(userBand, experienceLevelText) {
  const exp = normalizeText(experienceLevelText);

  if (userBand === "entry" && (exp.includes("3 5") || exp.includes("5") || exp.includes("senior"))) {
    return 0.6;
  }

  if (userBand === "junior" && (exp.includes("5") || exp.includes("senior"))) {
    return 0.7;
  }

  return 1;
}

function isLettersAndSpacesOnly(value) {
  return /^[A-Za-z\s]+$/.test(String(value || "").trim());
}

function validateStudentProfileInput(d) {
  const errors = {};

  if (!d.university || !String(d.university).trim()) {
    errors.university = "University is required";
  } else if (!isLettersAndSpacesOnly(d.university)) {
    errors.university = "University must contain only letters and spaces";
  }

  if (!d.major || !String(d.major).trim()) {
    errors.major = "Major is required";
  } else if (!isLettersAndSpacesOnly(d.major)) {
    errors.major = "Major must contain only letters and spaces";
  }

  if (d.currentRole && String(d.currentRole).trim() && !isLettersAndSpacesOnly(d.currentRole)) {
    errors.currentRole = "Current role must contain only letters and spaces";
  }

  const gpaValue = Number(d.gpa);
  if (d.gpa === "" || d.gpa === null || d.gpa === undefined || Number.isNaN(gpaValue)) {
    errors.gpa = "GPA is required";
  } else if (gpaValue < 0 || gpaValue > 4) {
    errors.gpa = "GPA must be between 0 and 4";
  }

  if (d.futureGoals && String(d.futureGoals).length > 300) {
    errors.futureGoals = "Future goals must not exceed 300 characters";
  }

  return errors;
}

function labelFromScore(key) {
  const labels = {
    technicalSkillsSemantic: "Technical skills",
    softSkillsSemantic: "Soft skills",
    toolsSemantic: "Tools",
    titleSemantic: "Current role",
    certificationSemantic: "Certifications",
    degreeSemantic: "Degree / major",
    preferredFieldSemantic: "Preferred field",
    personalityFit: "Personality fit",
    entryLevel: "Experience level",
    city: "Preferred location",
    salary: "Expected salary",
    academicFit: "Academic background",
    technicalFit: "Technical preparation",
    softFit: "Soft skills",
    careerFit: "Future goals",
    gpaFit: "GPA",
    budgetFit: "Budget / scholarship",
    educationInterest: "Interest in further study",
    universityBonus: "Preferred university",
    locationBonus: "Preferred location",
  };

  return labels[key] || key;
}

function buildMatchInsights(scores) {
  const items = Object.entries(scores).map(([key, value]) => ({
    key,
    label: labelFromScore(key),
    value: Number(value || 0),
  }));

  const topMatches = items
    .filter((item) => item.value >= 0.6)
    .sort((a, b) => b.value - a.value)
    .map((item) => ({
      key: item.key,
      label: item.label,
      score: Number((item.value * 100).toFixed(1)),
    }));

  const topMismatches = items
    .filter((item) => item.value < 0.6)
    .sort((a, b) => a.value - b.value)
    .map((item) => ({
      key: item.key,
      label: item.label,
      score: Number((item.value * 100).toFixed(1)),
    }));

  return { topMatches, topMismatches };
}

function cleanText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function isLikelyUrl(value) {
  return /^https?:\/\//i.test(cleanText(value));
}

function searchLink(query) {
  return `https://www.google.com/search?q=${encodeURIComponent(cleanText(query))}`;
}

function resourceItem(title, link, note) {
  return {
    title: cleanText(title),
    link: cleanText(link),
    note: cleanText(note),
  };
}

function durationForStep(index) {
  const durations = ["1-2 weeks", "2-3 weeks", "3-4 weeks", "1-2 months", "1 month", "2-4 weeks"];
  return durations[index] || "2-3 weeks";
}

function topItems(items, count = 3) {
  return Array.from(new Set((items || []).map((item) => cleanText(item)).filter(Boolean))).slice(0, count);
}

function sentenceList(items) {
  const cleanItems = topItems(items, 4);
  if (cleanItems.length === 0) return "";
  if (cleanItems.length === 1) return cleanItems[0];
  if (cleanItems.length === 2) return `${cleanItems[0]} and ${cleanItems[1]}`;
  return `${cleanItems.slice(0, -1).join(", ")}, and ${cleanItems[cleanItems.length - 1]}`;
}

function describeSalary(job) {
  const min = toNumber(job.min_salary);
  const max = toNumber(job.max_salary);
  if (min !== null && max !== null) return `${min.toLocaleString()}-${max.toLocaleString()} AED`;
  if (min !== null) return `${min.toLocaleString()}+ AED`;
  return "salary not specified";
}

function matchCoursesToText(text, courses, count = 2) {
  return (courses || [])
    .map((course) => {
      const score = phraseSimilarity(
        text,
        `${course.title || ""} ${course.field || ""} ${arrayToText(course.skills)}`
      );

      return {
        score,
        course,
      };
    })
    .filter((item) => item.score > 0.08 && isLikelyUrl(item.course.course_link))
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map(({ course }) =>
      resourceItem(
        `${cleanText(course.title)}${cleanText(course.provider) ? ` - ${cleanText(course.provider)}` : ""}`,
        course.course_link,
        cleanText(course.field) || "Related course"
      )
    );
}

function createCareerFallback(studentProfile, selectedJob, relatedCourses) {
  const skillFocus = topItems(selectedJob.technical_skills, 3);
  const toolFocus = topItems(selectedJob.tools, 3);
  const softFocus = topItems(selectedJob.soft_skills, 3);
  const certFocus = topItems(selectedJob.certification, 2);
  const courseCards = (relatedCourses || []).slice(0, 3).map((course) => ({
    title: cleanText(course.title),
    provider: cleanText(course.provider),
    link: cleanText(course.course_link),
    reason: `Builds practical strength in ${topItems(course.skills, 2).join(" and ") || cleanText(course.field) || "this role area"}.`,
  }));

  return {
    careerRoadmap: {
      jobTitle: cleanText(selectedJob.title) || "Career Target",
      explanation: `A practical roadmap to move toward ${cleanText(selectedJob.title) || "this target role"} using the student's current background, the job requirements, and the linked course records.`,
      overallDuration: cleanText(studentProfile.timeline) || "6 months",
      steps: [
        {
          phase: "Target Alignment",
          title: "Confirm the role target",
          details: `${cleanText(selectedJob.title)} is stored in the database as a ${cleanText(selectedJob.field)} role in ${cleanText(selectedJob.city) || "the UAE"} with an expected salary range of ${describeSalary(selectedJob)} and an experience target of ${cleanText(selectedJob.experience_level) || "not specified"}. Start by comparing your current profile, timeline, and preferred field against the recorded role requirements such as ${sentenceList(skillFocus) || "the listed technical skills"}, so the rest of the roadmap stays tied to this exact backend record rather than generic advice.`,
          duration: durationForStep(0),
          actions: [
            `List the top 3 skills this role requires: ${skillFocus.join(", ") || "core technical skills"}.`,
            "Write down what you already have and what is still missing.",
            `Set a weekly study plan that fits your ${cleanText(studentProfile.timeline) || "target timeline"}.`,
          ],
          recommendedResources: [
            resourceItem(
              `${cleanText(selectedJob.title)} job listing`,
              selectedJob.job_link || searchLink(`${selectedJob.title} UAE jobs`),
              "Use this to review role expectations"
            ),
            resourceItem(
              `${cleanText(selectedJob.field)} skills search`,
              searchLink(`${selectedJob.field} roadmap skills`),
              "Find extra role preparation ideas"
            ),
          ],
          courses: [],
        },
        {
          phase: "Core Skills",
          title: "Strengthen the technical base",
          details: `The selected job record highlights ${sentenceList(skillFocus) || "core technical capability"} as key technical expectations, and it also lists tools such as ${sentenceList(toolFocus) || "industry-standard tools"}. Use this step to close the highest-value gaps first, because your later portfolio, interviews, and applications will look much stronger when they clearly connect to the exact database skills attached to ${cleanText(selectedJob.title)}.`,
          duration: durationForStep(1),
          actions: [
            `Focus on ${skillFocus[0] || "the main technical skill"} with guided practice.`,
            `Add one structured study block for ${skillFocus[1] || "related concepts"} each week.`,
            `Practice using ${toolFocus[0] || "industry tools"} in small exercises.`,
          ],
          recommendedResources: matchCoursesToText(`${skillFocus.join(" ")} ${toolFocus.join(" ")}`, relatedCourses, 2),
          courses: courseCards.slice(0, 1),
        },
        {
          phase: "Projects",
          title: "Build proof through projects",
          details: `Your portfolio should demonstrate work that looks relevant to the role description and outcomes saved for ${cleanText(selectedJob.title)}. Since the database connects this job to related courses and to a field of ${cleanText(selectedJob.field)}, build projects that make those technical skills visible in practice, especially around ${sentenceList(skillFocus) || cleanText(selectedJob.field)}. This turns the backend record into concrete evidence recruiters can understand quickly.`,
          duration: durationForStep(2),
          actions: [
            `Build 1 project focused on ${skillFocus[0] || cleanText(selectedJob.field)}.`,
            "Document your work clearly on GitHub or in a portfolio file.",
            "Add measurable outcomes, screenshots, and a short reflection for each project.",
          ],
          recommendedResources: [
            resourceItem(
              `${cleanText(selectedJob.field)} portfolio ideas`,
              searchLink(`${selectedJob.field} portfolio project examples`),
              "Project inspiration"
            ),
            ...matchCoursesToText(cleanText(selectedJob.field), relatedCourses, 1),
          ],
          courses: courseCards.slice(1, 2),
        },
        {
          phase: "Readiness",
          title: "Prepare tools and credentials",
          details: `Translate your preparation into application-ready proof using the same language the job record uses. If the database lists soft skills like ${sentenceList(softFocus) || "communication and teamwork"} or certifications such as ${sentenceList(certFocus) || "relevant credentials"}, reflect those clearly in your CV, LinkedIn profile, and project write-ups so your materials mirror the actual stored requirements for this target role.`,
          duration: durationForStep(3),
          actions: [
            "Update your CV to highlight technical skills, tools, and project outcomes.",
            "Add certifications or course completions that match this role.",
            "Prepare short explanations for each project and skill on your resume.",
          ],
          recommendedResources: [
            resourceItem("Role-focused CV checklist", searchLink(`${selectedJob.title} resume checklist`), "CV guidance"),
            resourceItem("LinkedIn profile guide", searchLink(`LinkedIn profile tech student guide`), "Profile prep"),
          ],
          courses: courseCards.slice(2, 3),
        },
        {
          phase: "Interview Prep",
          title: "Practice for selection rounds",
          details: `Interview preparation should connect your profile directly to the backend job record: the field, experience level, tools, and skill expectations. Practice explaining how your major, projects, and selected courses prepare you for ${cleanText(selectedJob.title)}, and be ready to speak about both the technical expectations (${sentenceList(skillFocus) || "core skills"}) and the soft-skill expectations (${sentenceList(softFocus) || "teamwork and communication"}).`,
          duration: durationForStep(4),
          actions: [
            `Practice explaining how your background connects to ${cleanText(selectedJob.title)}.`,
            "Review common technical interview questions for the role.",
            "Run at least 2 mock interviews with a friend or mentor.",
          ],
          recommendedResources: [
            resourceItem(
              `${cleanText(selectedJob.title)} interview questions`,
              searchLink(`${selectedJob.title} interview questions`),
              "Interview practice"
            ),
            resourceItem("Mock interview checklist", searchLink(`mock interview checklist tech role`), "Preparation guide"),
          ],
          courses: [],
        },
        {
          phase: "Applications",
          title: "Apply and iterate",
          details: `Apply strategically to roles that resemble this stored job record in field, city, and level. Because the selected record already includes a job link and location context, use it as your benchmark while you track responses, notice repeated employer expectations, and refine your CV or portfolio. The goal is not only to send applications, but to steadily align your profile more closely with the backend role data you chose.`,
          duration: durationForStep(5),
          actions: [
            `Apply to entry-level ${cleanText(selectedJob.title)} roles in ${cleanText(studentProfile.preferredLocation) || "the UAE"}.`,
            "Track every application in a simple spreadsheet.",
            "Refine your portfolio and CV after each interview cycle.",
          ],
          recommendedResources: [
            resourceItem("Application tracker template", searchLink(`job application tracker template`), "Track progress"),
            resourceItem(
              `${cleanText(selectedJob.title)} jobs in UAE`,
              selectedJob.job_link || searchLink(`${selectedJob.title} UAE jobs`),
              "Live job search"
            ),
          ],
          courses: [],
        },
      ],
    },
  };
}

function createEducationFallback(studentProfile, selectedProgram) {
  const skillsGained = topItems(selectedProgram.skills_gained || selectedProgram.technical_skills, 3);
  const backgrounds = cleanText(selectedProgram.suitable_backgrounds);
  const docs = cleanText(selectedProgram.required_documents);

  return {
    educationRoadmap: {
      programName: cleanText(selectedProgram.program_name) || "Education Program",
      explanation: `A practical education roadmap for ${cleanText(selectedProgram.program_name) || "the selected program"} based on the student's current preparation and the program record.`,
      overallDuration: cleanText(studentProfile.timeline) || cleanText(selectedProgram.duration) || "6 months",
      steps: [
        {
          phase: "Research",
          title: "Understand the program fit",
          details: `${cleanText(selectedProgram.program_name)} is stored in the database as a ${cleanText(selectedProgram.specialization) || cleanText(selectedProgram.field)} program at ${cleanText(selectedProgram.university)} in ${cleanText(selectedProgram.city)}. Begin by understanding how its specialization, listed career outcomes, and study duration of ${cleanText(selectedProgram.duration) || "the recorded timeline"} fit your goals. Also compare your background with the stored suitable backgrounds${backgrounds ? `: ${backgrounds}` : ""}, so your preparation is based on the real program record.`,
          duration: durationForStep(0),
          actions: [
            "Read the program structure and list the most important modules.",
            `Compare your current major and interests with ${cleanText(selectedProgram.field)}.`,
            "Write down 3 reasons this program matches your future goals.",
          ],
          recommendedResources: [
            resourceItem(
              `${cleanText(selectedProgram.program_name)} official search`,
              searchLink(`${selectedProgram.university} ${selectedProgram.program_name}`),
              "Find the official program page"
            ),
            resourceItem(
              `${cleanText(selectedProgram.university)} admissions`,
              searchLink(`${selectedProgram.university} admissions`),
              "Admissions information"
            ),
          ],
        },
        {
          phase: "Academic Preparation",
          title: "Strengthen academic readiness",
          details: `The program record highlights knowledge areas and skills that support success, including ${sentenceList(skillsGained) || sentenceList(selectedProgram.education_skills) || "core preparation topics"}. Use this step to strengthen the academic foundation that the database suggests is relevant for this pathway. If your current profile is weaker in one of these areas, treat that as a priority before application or enrollment.`,
          duration: durationForStep(1),
          actions: [
            `Review ${skillsGained[0] || "the core subject area"} at an introductory level.`,
            `Practice one supporting area such as ${skillsGained[1] || "technical foundations"}.`,
            "Create a weekly study routine and revision checklist.",
          ],
          recommendedResources: [
            resourceItem(
              `${skillsGained[0] || "Core subject"} study guide`,
              searchLink(`${skillsGained[0] || selectedProgram.field} introductory course`),
              "Background preparation"
            ),
            resourceItem("Study planning template", searchLink(`study planning template students`), "Planning support"),
          ],
        },
        {
          phase: "Application Prep",
          title: "Prepare admission documents",
          details: `Prepare your application package based on the exact stored admission expectations for this program. The database record includes document requirements${docs ? ` such as ${docs}` : ""}. Use this stage to organize those items early, improve the quality of your statement and CV, and make sure your application materials clearly show why you match the program's field and specialization.`,
          duration: durationForStep(2),
          actions: [
            "Prepare your academic transcript and ID documents.",
            "Draft a short statement of purpose focused on your goals.",
            "List deadlines and document submission requirements in one place.",
          ],
          recommendedResources: [
            resourceItem("Statement of purpose template", searchLink(`statement of purpose template graduate program`), "Writing help"),
            resourceItem("University application checklist", searchLink(`graduate program application checklist`), "Document checklist"),
          ],
        },
        {
          phase: "Budget Planning",
          title: "Plan tuition and support",
          details: `Match the financial side of the program to your budget preferences using the stored tuition and scholarship information. This record lists tuition as ${cleanText(selectedProgram.tuition_fee) || "not specified"}, so use that to judge whether your selected study budget and scholarship preference are realistic. A strong financial plan helps you choose confidently and reduces the risk of reaching the offer stage without a workable funding plan.`,
          duration: durationForStep(3),
          actions: [
            `Review tuition details: ${cleanText(selectedProgram.tuition_fee) || "check latest fee details"}.`,
            "Look for scholarship or funding options that fit your profile.",
            "Estimate living, transport, and materials costs.",
          ],
          recommendedResources: [
            resourceItem(
              `${cleanText(selectedProgram.university)} scholarships`,
              searchLink(`${selectedProgram.university} scholarship`),
              "Funding options"
            ),
            resourceItem("Student budget worksheet", searchLink(`student budget worksheet`), "Budget planning"),
          ],
        },
        {
          phase: "Skill Building",
          title: "Build early portfolio evidence",
          details: `Before joining the program, create small proof-of-interest work connected to the skills the database says you are likely to gain, such as ${sentenceList(skillsGained) || "field-relevant capabilities"}. This helps bridge the gap between your current profile and the program's specialization, and it gives you a stronger narrative when explaining why this exact record is the right next academic step for you.`,
          duration: durationForStep(4),
          actions: [
            `Complete a mini project related to ${skillsGained[0] || cleanText(selectedProgram.specialization) || "the program focus"}.`,
            "Organize your notes and project files in one folder or portfolio.",
            "Reflect on what you want to improve once enrolled.",
          ],
          recommendedResources: [
            resourceItem(
              `${skillsGained[0] || selectedProgram.field} mini project ideas`,
              searchLink(`${skillsGained[0] || selectedProgram.field} beginner project ideas`),
              "Project ideas"
            ),
            resourceItem("Beginner portfolio examples", searchLink(`student portfolio examples technology`), "Portfolio reference"),
          ],
        },
        {
          phase: "Enrollment Readiness",
          title: "Finalize and transition",
          details: `Use the final stage to transition from applicant to ready student. Review the stored duration, location, required documents, and field focus once more so your next steps are organized before classes begin. By this point, your plan should connect your current profile, the program's academic expectations, and the long-term outcomes listed in the database into one clear education pathway.`,
          duration: durationForStep(5),
          actions: [
            "Submit the application before the deadline.",
            "Prepare a first-semester study plan and calendar.",
            "Review the tools or software you may need from day one.",
          ],
          recommendedResources: [
            resourceItem("Enrollment checklist", searchLink(`${selectedProgram.university} enrollment checklist`), "Enrollment steps"),
            resourceItem("First semester planning guide", searchLink(`first semester study planning guide`), "Start strong"),
          ],
        },
      ],
    },
  };
}

function normalizeResourceList(resources) {
  if (!Array.isArray(resources)) return [];

  return resources
    .map((item) => {
      if (!item) return null;
      if (typeof item === "string") {
        const text = cleanText(item);
        if (!text) return null;
        return isLikelyUrl(text) ? resourceItem(text, text, "") : { title: text };
      }

      const title = cleanText(item.title || item.label || item.name);
      const link = cleanText(item.link || item.url || item.href);
      const note = cleanText(item.note || item.reason || "");

      if (!title && !link) return null;
      return { title: title || link, link, note };
    })
    .filter(Boolean);
}

function enrichCareerRoadmapLinks(roadmap, selectedJob, relatedCourses) {
  if (!roadmap?.careerRoadmap?.steps) return roadmap;

  const steps = roadmap.careerRoadmap.steps.map((step, index) => {
    const baseText = `${step.title || ""} ${step.details || ""} ${arrayToText(step.actions)}`;
    const matched = matchCoursesToText(baseText, relatedCourses, 2);
    const normalized = normalizeResourceList(step.recommendedResources);

    if (index === 0 && selectedJob?.job_link) {
      normalized.unshift(
        resourceItem(`${cleanText(selectedJob.title)} job listing`, selectedJob.job_link, "Original linked role")
      );
    }

    return {
      ...step,
      recommendedResources: [...normalized, ...matched].slice(0, 4),
    };
  });

  return {
    ...roadmap,
    careerRoadmap: {
      ...roadmap.careerRoadmap,
      steps,
    },
  };
}

function enrichEducationRoadmapLinks(roadmap, selectedProgram) {
  if (!roadmap?.educationRoadmap?.steps) return roadmap;

  const steps = roadmap.educationRoadmap.steps.map((step, index) => {
    const normalized = normalizeResourceList(step.recommendedResources);

    if (index === 0) {
      normalized.unshift(
        resourceItem(
          `${cleanText(selectedProgram.program_name)} official search`,
          searchLink(`${selectedProgram.university} ${selectedProgram.program_name}`),
          "Find the official page"
        )
      );
    }

    return {
      ...step,
      recommendedResources: normalized.slice(0, 4),
    };
  });

  return {
    ...roadmap,
    educationRoadmap: {
      ...roadmap.educationRoadmap,
      steps,
    },
  };
}

function extractJsonObject(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("No JSON object found in model output");
  }

  return JSON.parse(text.slice(start, end + 1));
}

async function generateWithOllama(systemPrompt, userPayload) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        format: "json",
        prompt: `${systemPrompt}\n\nInput JSON:\n${JSON.stringify(userPayload, null, 2)}`,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Ollama request failed with status ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    return extractJsonObject(data.response || "");
  } finally {
    clearTimeout(timeout);
  }
}

async function generateCareerRoadmap(studentProfile, selectedJob, relatedCourses) {
  const fallback = enrichCareerRoadmapLinks(
    createCareerFallback(studentProfile, selectedJob, relatedCourses),
    selectedJob,
    relatedCourses
  );

  const systemPrompt = `
Return valid JSON only.
Create exactly this shape:
{
  "careerRoadmap": {
    "jobTitle": "string",
    "explanation": "string",
    "overallDuration": "string",
    "steps": [
      {
        "phase": "string",
        "title": "string",
        "details": "string",
        "duration": "string",
        "actions": ["string", "string"],
        "recommendedResources": ["string"],
        "courses": [
          {
            "title": "string",
            "provider": "string",
            "link": "string",
            "reason": "string"
          }
        ]
      }
    ]
  }
}
Rules:
- Exactly 6 steps.
- Keep steps practical, specific, and student-friendly.
- Use only courses from relatedCourses if you include course cards.
- Every step must include duration, actions, and recommendedResources.
`.trim();

  try {
    const generated = await generateWithOllama(systemPrompt, {
      studentProfile,
      selectedJob,
      relatedCourses,
    });

    if (generated?.careerRoadmap?.steps?.length === 6) {
      return enrichCareerRoadmapLinks(generated, selectedJob, relatedCourses);
    }
  } catch (err) {
    console.warn("OLLAMA CAREER ROADMAP FALLBACK:", err.message);
  }

  return fallback;
}

async function generateEducationRoadmap(studentProfile, selectedProgram) {
  const fallback = enrichEducationRoadmapLinks(
    createEducationFallback(studentProfile, selectedProgram),
    selectedProgram
  );

  const systemPrompt = `
Return valid JSON only.
Create exactly this shape:
{
  "educationRoadmap": {
    "programName": "string",
    "explanation": "string",
    "overallDuration": "string",
    "steps": [
      {
        "phase": "string",
        "title": "string",
        "details": "string",
        "duration": "string",
        "actions": ["string", "string"],
        "recommendedResources": ["string"]
      }
    ]
  }
}
Rules:
- Exactly 6 steps.
- Keep steps practical, specific, and student-friendly.
- Every step must include duration, actions, and recommendedResources.
`.trim();

  try {
    const generated = await generateWithOllama(systemPrompt, {
      studentProfile,
      selectedProgram,
    });

    if (generated?.educationRoadmap?.steps?.length === 6) {
      return enrichEducationRoadmapLinks(generated, selectedProgram);
    }
  } catch (err) {
    console.warn("OLLAMA EDUCATION ROADMAP FALLBACK:", err.message);
  }

  return fallback;
}

app.post("/api/student-profile", requireAuth, async (req, res) => {
  try {
    const payload = req.body;
    const validationErrors = validateStudentProfileInput(payload);

    if (Object.keys(validationErrors).length > 0) {
      return res.status(400).json({
        ok: false,
        error: "Validation failed",
        validationErrors,
      });
    }

    const result = saveFinalProfile(req.user.userId, payload);
    res.json({ ok: true, ...result });
  } catch (err) {
    console.error("INSERT FINAL PROFILE ERROR:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/api/student-profile/latest", requireAuth, async (req, res) => {
  try {
    res.json({
      ok: true,
      profile: getLatestProfile(req.user.userId, false),
    });
  } catch (err) {
    console.error("LATEST PROFILE ERROR:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/api/student-profile/draft", requireAuth, async (req, res) => {
  try {
    res.json({
      ok: true,
      profile: getLatestProfile(req.user.userId, true),
    });
  } catch (err) {
    console.error("GET DRAFT PROFILE ERROR:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/student-profile/draft", requireAuth, async (req, res) => {
  try {
    const result = saveDraftProfile(req.user.userId, req.body);
    res.json({ ok: true, ...result });
  } catch (err) {
    console.error("SAVE DRAFT PROFILE ERROR:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/api/saved-roadmaps", requireAuth, async (req, res) => {
  try {
    res.json({
      ok: true,
      roadmaps: getSavedRoadmaps(req.user.userId),
    });
  } catch (err) {
    console.error("GET SAVED ROADMAPS ERROR:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/saved-roadmaps", requireAuth, async (req, res) => {
  try {
    const { profileId, roadmapType, title, targetName, roadmapData } = req.body;

    if (!roadmapType || !title || !targetName || !roadmapData) {
      return res.status(400).json({
        ok: false,
        error: "roadmapType, title, targetName, and roadmapData are required",
      });
    }

    const result = createSavedRoadmap(req.user.userId, {
      profileId,
      roadmapType,
      title,
      targetName,
      roadmapData,
    });

    if (result.error) {
      return res.status(400).json({ ok: false, error: result.error });
    }

    res.json({ ok: true, id: result.id });
  } catch (err) {
    console.error("SAVE ROADMAP ERROR:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.delete("/api/saved-roadmaps/:id", requireAuth, async (req, res) => {
  try {
    const deleted = deleteSavedRoadmap(req.user.userId, Number(req.params.id));

    if (!deleted) {
      return res.status(404).json({ ok: false, error: "Saved roadmap not found" });
    }

    res.json({ ok: true });
  } catch (err) {
    console.error("DELETE SAVED ROADMAP ERROR:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/auth/signup", signup);
app.post("/api/auth/login", login);

app.post("/api/recommend-jobs", requireAuth, async (req, res) => {
  try {
    const d = req.body;
    const jobs = getJobs();
    const userExperienceBand = inferExperienceBand(d.currentRole, d.yearOfStudy);

    const rankedJobs = jobs.map((job) => {
      const scores = {
        technicalSkillsSemantic: phraseSimilarity(arrayToText(d.technicalSkills), arrayToText(job.technical_skills)),
        softSkillsSemantic: phraseSimilarity(arrayToText(d.softSkills), arrayToText(job.soft_skills)),
        toolsSemantic: phraseSimilarity(arrayToText(d.tools), arrayToText(job.tools)),
        titleSemantic: phraseSimilarity(d.currentRole, job.title),
        certificationSemantic: phraseSimilarity(arrayToText(d.certifications), arrayToText(job.certification)),
        degreeSemantic: phraseSimilarity(d.major, `${job.degree_required || ""} ${job.field || ""}`),
        preferredFieldSemantic: phraseSimilarity(d.preferredField, job.field),
        personalityFit: personalityScore(d.personalityAnswers, job),
        entryLevel: entryLevelScore(userExperienceBand, job.entry_level, job.experience_level),
        city: cityScore(d.preferredLocation, job.city),
        salary: salaryScore(d.expectedSalary, job.min_salary, job.max_salary),
      };

      const weights = {
        technicalSkillsSemantic: 0.2,
        softSkillsSemantic: 0.1,
        toolsSemantic: 0.12,
        titleSemantic: 0.15,
        certificationSemantic: 0.1,
        degreeSemantic: 0.1,
        preferredFieldSemantic: 0.1,
        personalityFit: 0.08,
        entryLevel: 0.05,
        city: 0.05,
        salary: 0.05,
      };

      const baseScore =
        scores.technicalSkillsSemantic * weights.technicalSkillsSemantic +
        scores.softSkillsSemantic * weights.softSkillsSemantic +
        scores.toolsSemantic * weights.toolsSemantic +
        scores.titleSemantic * weights.titleSemantic +
        scores.certificationSemantic * weights.certificationSemantic +
        scores.degreeSemantic * weights.degreeSemantic +
        scores.preferredFieldSemantic * weights.preferredFieldSemantic +
        scores.personalityFit * weights.personalityFit +
        scores.entryLevel * weights.entryLevel +
        scores.city * weights.city +
        scores.salary * weights.salary;

      const finalScore = baseScore * experiencePenalty(userExperienceBand, job.experience_level);
      const insights = buildMatchInsights(scores);

      return {
        ...job,
        title: cleanText(job.title),
        match_score: Number((finalScore * 100).toFixed(2)),
        scores,
        topMatches: insights.topMatches,
        topMismatches: insights.topMismatches,
      };
    });

    res.json({
      ok: true,
      jobs: rankedJobs.sort((a, b) => b.match_score - a.match_score).slice(0, 5),
    });
  } catch (err) {
    console.error("RECOMMEND JOBS ERROR:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/recommend-education", requireAuth, async (req, res) => {
  try {
    const d = req.body;
    const programs = getPrograms();

    const rankedPrograms = programs.map((program) => {
      const scores = {
        academicFit: phraseSimilarity(
          `${d.major || ""} ${d.preferredField || ""}`,
          `${program.field || ""} ${program.specialization || ""} ${program.suitable_backgrounds || ""}`
        ),
        technicalFit: phraseSimilarity(
          arrayToText(d.technicalSkills),
          `${arrayToText(program.technical_skills)} ${arrayToText(program.skills_gained)}`
        ),
        preferredFieldFit: phraseSimilarity(d.preferredField, `${program.field || ""} ${program.specialization || ""}`),
        softFit: phraseSimilarity(arrayToText(d.softSkills), arrayToText(program.soft_skills)),
        careerFit: d.futureGoals
          ? phraseSimilarity(d.futureGoals, program.career_outcomes)
          : 0.4,
        gpaFit: gpaScore(d.gpa, program.minimum_gpa),
        budgetFit: budgetScholarshipScore(d.studyBudget, d.scholarshipNeeded, program.tuition_fee),
        educationInterest: educationInterestScore(d.personalityAnswers),
        universityBonus: preferenceBonus(d.university, program.university),
        locationBonus: cityScore(d.preferredLocation, program.city),
      };

      const weights = {
        academicFit: 0.24,
        technicalFit: 0.14,
        preferredFieldFit: 0.12,
        softFit: 0.1,
        careerFit: 0.1,
        gpaFit: 0.1,
        budgetFit: 0.12,
        educationInterest: 0.05,
        universityBonus: 0.02,
        locationBonus: 0.01,
      };

      const finalScore =
        scores.academicFit * weights.academicFit +
        scores.technicalFit * weights.technicalFit +
        scores.preferredFieldFit * weights.preferredFieldFit +
        scores.softFit * weights.softFit +
        scores.careerFit * weights.careerFit +
        scores.gpaFit * weights.gpaFit +
        scores.budgetFit * weights.budgetFit +
        scores.educationInterest * weights.educationInterest +
        scores.universityBonus * weights.universityBonus +
        scores.locationBonus * weights.locationBonus;

      const insights = buildMatchInsights(scores);

      return {
        ...program,
        match_score: Number((finalScore * 100).toFixed(2)),
        scores,
        topMatches: insights.topMatches,
        topMismatches: insights.topMismatches,
      };
    });

    res.json({
      ok: true,
      programs: rankedPrograms.sort((a, b) => b.match_score - a.match_score).slice(0, 3),
    });
  } catch (err) {
    console.error("RECOMMEND EDUCATION ERROR:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/generate-roadmaps", requireAuth, async (req, res) => {
  try {
    const { studentProfile, selectedJob } = req.body;

    if (!selectedJob?.id) {
      return res.status(400).json({
        ok: false,
        error: "selectedJob with valid id is required",
      });
    }

    const exactJob = getJobById(Number(selectedJob.id));
    if (!exactJob) {
      return res.status(404).json({ ok: false, error: "Selected job not found" });
    }

    const relatedCourses = getRelatedCoursesForJob(exactJob.id).map((course) => ({
      ...course,
      title: cleanText(course.title),
      provider: cleanText(course.provider),
      course_link: cleanText(course.course_link),
    }));

    const roadmap = await generateCareerRoadmap(studentProfile || {}, exactJob, relatedCourses);

    res.json({
      ok: true,
      selectedJob: {
        ...exactJob,
        title: cleanText(exactJob.title),
      },
      relatedCourses,
      careerRoadmap: roadmap.careerRoadmap,
    });
  } catch (err) {
    console.error("GENERATE CAREER ROADMAP ERROR:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/generate-education-roadmap", requireAuth, async (req, res) => {
  try {
    const { studentProfile, selectedProgram } = req.body;

    if (!selectedProgram?.id) {
      return res.status(400).json({
        ok: false,
        error: "selectedProgram with valid id is required",
      });
    }

    const exactProgram = getProgramById(Number(selectedProgram.id));
    if (!exactProgram) {
      return res.status(404).json({ ok: false, error: "Selected program not found" });
    }

    const roadmap = await generateEducationRoadmap(studentProfile || {}, exactProgram);

    res.json({
      ok: true,
      selectedProgram: exactProgram,
      educationRoadmap: roadmap.educationRoadmap,
    });
  } catch (err) {
    console.error("GENERATE EDUCATION ROADMAP ERROR:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
  console.log(`Using JSON storage at app_backend/data/db.json`);
  console.log(`Using Ollama model "${OLLAMA_MODEL}" at ${OLLAMA_BASE_URL}`);
});
