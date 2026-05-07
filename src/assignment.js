const path = require("path");

const DEFAULT_TITLE = "Untitled Assignment";

const LANGUAGE_BY_EXTENSION = {
  ".java": "java",
  ".py": "python",
  ".js": "javascript",
  ".c": "c",
  ".cpp": "cpp",
};

function detectLanguage(fileName) {
  const extension = path.extname(fileName || "").toLowerCase();
  const language = LANGUAGE_BY_EXTENSION[extension];

  if (!language) {
    throw new Error(
      `La extensión "${extension || "(sin extensión)"}" no está soportada.`
    );
  }

  return language;
}

function normalizeCodeFiles(files) {
  if (!Array.isArray(files) || files.length === 0) {
    throw new Error("Debes subir al menos un archivo de código.");
  }

  const normalizedFiles = files.map((file) => {
    const language = detectLanguage(file.originalname);

    return {
      name: file.originalname,
      content: file.buffer.toString("utf8"),
      language,
    };
  });

  const languageSet = new Set(normalizedFiles.map((file) => file.language));

  if (languageSet.size > 1) {
    throw new Error(
      "Todos los archivos del ejercicio deben pertenecer al mismo lenguaje."
    );
  }

  return normalizedFiles;
}

function orderCodeFiles(files, mainFileName) {
  const selectedMainFileName =
    typeof mainFileName === "string" ? mainFileName.trim() : "";

  if (!selectedMainFileName) {
    return files;
  }

  const mainFileIndex = files.findIndex((file) => file.name === selectedMainFileName);

  if (mainFileIndex === -1) {
    throw new Error("La clase principal seleccionada no existe entre los archivos subidos.");
  }

  return [
    files[mainFileIndex],
    ...files.slice(0, mainFileIndex),
    ...files.slice(mainFileIndex + 1),
  ];
}

function resolveAssignmentTitle(textFile, assignmentTitle) {
  const trimmedTitle =
    typeof assignmentTitle === "string" ? assignmentTitle.trim() : "";

  if (trimmedTitle) {
    return trimmedTitle;
  }

  if (textFile?.originalname) {
    return path.parse(textFile.originalname).name || DEFAULT_TITLE;
  }

  return DEFAULT_TITLE;
}

function resolveAssignmentContent(assignmentText, textFile) {
  const trimmedText = typeof assignmentText === "string" ? assignmentText.trim() : "";

  if (trimmedText) {
    return trimmedText;
  }

  if (textFile?.buffer) {
    return textFile.buffer.toString("utf8").trim();
  }

  return "";
}

function buildAssignmentPayload({
  codeFiles,
  assignmentText,
  assignmentTitle,
  mainFileName,
  textFile,
}) {
  const normalizedFiles = orderCodeFiles(normalizeCodeFiles(codeFiles), mainFileName);
  const codeTemplate = normalizedFiles.map((file) => ({
    name: file.name,
    content: file.content,
    readonly_ranges: [],
  }));

  return {
    version: 1,
    assignment: {
      title: resolveAssignmentTitle(textFile, assignmentTitle),
      content: resolveAssignmentContent(assignmentText, textFile),
      language: normalizedFiles[0].language,
      code_template: JSON.stringify(codeTemplate),
      modal_solution: "",
      eval_method: "manual",
      enable_grade: 0,
      enable_late_submission: 0,
      enable_auto_mark_complete: null,
      editor_copy_paste: 1,
      editor_file_upload: 1,
      autolock: 0,
      testcase_visible: 0,
      code_template_readonly_ranges: null,
      testcases: [],
      seb_enabled: 0,
    },
  };
}

function slugifyTitle(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getExportFileName(title) {
  const base = slugifyTitle(title) || "onlinegdb-assignment";
  return `${base}.json`;
}

module.exports = {
  DEFAULT_TITLE,
  LANGUAGE_BY_EXTENSION,
  buildAssignmentPayload,
  detectLanguage,
  getExportFileName,
  normalizeCodeFiles,
  orderCodeFiles,
  resolveAssignmentContent,
  resolveAssignmentTitle,
};
