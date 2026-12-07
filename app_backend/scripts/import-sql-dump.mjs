import fs from "fs";
import path from "path";

const sourceFile =
  process.argv[2] || path.resolve(process.cwd(), "..", "Downloads", "Final Database.sql");
const outputFile =
  process.argv[3] || path.resolve(process.cwd(), "data", "db.json");

const tableConfigs = {
  users: {
    numeric: new Set(["id"]),
    json: new Set(),
    arrays: new Set(),
    booleans: new Set(),
  },
  student_profiles: {
    numeric: new Set(["id", "gpa", "user_id", "last_completed_step"]),
    json: new Set(["personality_answers"]),
    arrays: new Set(["technical_skills", "soft_skills", "certifications", "tools"]),
    booleans: new Set(["is_draft"]),
  },
  saved_roadmaps: {
    numeric: new Set(["id", "user_id", "profile_id"]),
    json: new Set(["roadmap_data"]),
    arrays: new Set(),
    booleans: new Set(),
  },
  programs: {
    numeric: new Set(["id", "minimum_gpa"]),
    json: new Set(),
    arrays: new Set(["education_skills", "technical_skills", "soft_skills", "skills_gained"]),
    booleans: new Set(),
  },
  jobs: {
    numeric: new Set(["id", "min_salary", "max_salary"]),
    json: new Set(),
    arrays: new Set(["technical_skills", "soft_skills", "tools", "certification"]),
    booleans: new Set(["entry_level"]),
  },
  courses: {
    numeric: new Set(["id"]),
    json: new Set(),
    arrays: new Set(["skills"]),
    booleans: new Set(),
  },
  job_courses: {
    numeric: new Set(["job_id", "course_id"]),
    json: new Set(),
    arrays: new Set(),
    booleans: new Set(),
  },
};

function parsePgArray(value) {
  if (!value || value === "{}") return [];

  const items = [];
  let current = "";
  let inQuotes = false;
  let escaping = false;

  for (let i = 1; i < value.length - 1; i += 1) {
    const char = value[i];

    if (escaping) {
      current += char;
      escaping = false;
      continue;
    }

    if (char === "\\") {
      escaping = true;
      continue;
    }

    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (char === "," && !inQuotes) {
      items.push(current);
      current = "";
      continue;
    }

    current += char;
  }

  items.push(current);

  return items
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .map((item) => item.replace(/\\n/g, "\n").trim());
}

function parseValue(tableName, column, rawValue) {
  if (rawValue === "\\N") return null;

  const config = tableConfigs[tableName];
  const value = rawValue;

  if (config.arrays.has(column)) return parsePgArray(value);
  if (config.json.has(column)) return JSON.parse(value);
  if (config.booleans.has(column)) return value === "t";
  if (config.numeric.has(column)) {
    const numeric = Number(value);
    return Number.isNaN(numeric) ? value : numeric;
  }

  return value.replace(/\\n/g, "\n");
}

function extractCopyBlocks(sqlText) {
  const lines = sqlText.split(/\r?\n/);
  const db = {};
  let currentTable = null;
  let currentColumns = [];
  let buffer = [];
  let currentRow = [];

  function flushBuffer() {
    if (!currentTable) return;
    db[currentTable] = buffer.map((line) => {
      const fields = line.split("\t");
      const record = {};

      currentColumns.forEach((column, index) => {
        record[column] = parseValue(currentTable, column, fields[index] ?? "\\N");
      });

      return record;
    });

    currentTable = null;
    currentColumns = [];
    buffer = [];
    currentRow = [];
  }

  for (const line of lines) {
    if (!currentTable) {
      const match = line.match(/^COPY public\.(\w+) \((.+)\) FROM stdin;$/);
      if (match) {
        const [, tableName, columnList] = match;
        if (tableConfigs[tableName]) {
          currentTable = tableName;
          currentColumns = columnList.split(", ").map((column) => column.trim());
          buffer = [];
        }
      }
      continue;
    }

    if (line === "\\.") {
      if (currentRow.length > 0) {
        buffer.push(currentRow.join("\n"));
        currentRow = [];
      }
      flushBuffer();
      continue;
    }

    currentRow.push(line);

    const combined = currentRow.join("\n");
    const fieldCount = combined.split("\t").length;

    if (fieldCount >= currentColumns.length) {
      buffer.push(combined);
      currentRow = [];
    }
  }

  flushBuffer();

  return db;
}

function buildMeta(db) {
  return {
    users: Math.max(0, ...db.users.map((item) => item.id || 0)),
    student_profiles: Math.max(0, ...db.student_profiles.map((item) => item.id || 0)),
    saved_roadmaps: Math.max(0, ...db.saved_roadmaps.map((item) => item.id || 0)),
    jobs: Math.max(0, ...db.jobs.map((item) => item.id || 0)),
    programs: Math.max(0, ...db.programs.map((item) => item.id || 0)),
    courses: Math.max(0, ...db.courses.map((item) => item.id || 0)),
  };
}

const sqlText = fs.readFileSync(sourceFile, "utf8");
const parsedDb = extractCopyBlocks(sqlText);

const fullDb = {
  meta: {
    importedAt: new Date().toISOString(),
    sourceFile,
    nextIds: buildMeta(parsedDb),
  },
  users: parsedDb.users || [],
  student_profiles: parsedDb.student_profiles || [],
  saved_roadmaps: parsedDb.saved_roadmaps || [],
  programs: parsedDb.programs || [],
  jobs: parsedDb.jobs || [],
  courses: parsedDb.courses || [],
  job_courses: parsedDb.job_courses || [],
};

fs.mkdirSync(path.dirname(outputFile), { recursive: true });
fs.writeFileSync(outputFile, JSON.stringify(fullDb, null, 2));

console.log(`Imported SQL dump into ${outputFile}`);
