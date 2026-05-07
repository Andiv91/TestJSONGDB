const supportedExtensions = {
  ".java": "java",
  ".py": "python",
  ".js": "javascript",
  ".c": "c",
  ".cpp": "cpp",
};

const form = document.getElementById("assignment-form");
const codeFilesInput = document.getElementById("codeFiles");
const assignmentTextFileInput = document.getElementById("assignmentTextFile");
const assignmentTitleInput = document.getElementById("assignmentTitle");
const assignmentTextArea = document.getElementById("assignmentText");
const mainFileField = document.getElementById("main-file-field");
const mainFileSelect = document.getElementById("mainFileName");
const fileList = document.getElementById("file-list");
const languageBadge = document.getElementById("language-badge");
const titleHelp = document.getElementById("title-help");
const message = document.getElementById("message");
const submitButton = document.getElementById("submitButton");

function getExtension(name) {
  const dotIndex = name.lastIndexOf(".");
  return dotIndex >= 0 ? name.slice(dotIndex).toLowerCase() : "";
}

function getDetectedLanguage(files) {
  const languages = new Set();

  for (const file of files) {
    const language = supportedExtensions[getExtension(file.name)];
    if (!language) {
      return { error: `La extensión ${getExtension(file.name) || "(sin extensión)"} no está soportada.` };
    }
    languages.add(language);
  }

  if (languages.size > 1) {
    return { error: "Todos los archivos deben pertenecer al mismo lenguaje." };
  }

  return { language: languages.values().next().value || null };
}

function updateFileSummary() {
  const files = Array.from(codeFilesInput.files || []);
  const previousMainFileName = mainFileSelect.value;
  fileList.innerHTML = "";
  mainFileSelect.innerHTML = "";

  if (files.length === 0) {
    const emptyState = document.createElement("li");
    emptyState.textContent = "No hay archivos seleccionados.";
    fileList.appendChild(emptyState);
    languageBadge.textContent = "Sin detectar";
    languageBadge.dataset.state = "idle";
    mainFileField.hidden = true;
    return;
  }

  files.forEach((file) => {
    const item = document.createElement("li");
    item.textContent = `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`;
    fileList.appendChild(item);
  });

  const result = getDetectedLanguage(files);
  if (result.error) {
    languageBadge.textContent = "Inválido";
    languageBadge.dataset.state = "error";
    mainFileField.hidden = true;
    showMessage(result.error, "error");
    return;
  }

  if (files.length > 1) {
    files.forEach((file) => {
      const option = document.createElement("option");
      option.value = file.name;
      option.textContent = file.name;
      mainFileSelect.appendChild(option);
    });

    if (files.some((file) => file.name === previousMainFileName)) {
      mainFileSelect.value = previousMainFileName;
    }

    mainFileField.hidden = false;
  } else {
    mainFileField.hidden = true;
  }

  languageBadge.textContent = result.language;
  languageBadge.dataset.state = "success";
  clearMessage();
}

function updateTitlePreview() {
  const file = assignmentTextFileInput.files?.[0];
  if (!file) {
    titleHelp.textContent = "Este título tendrá prioridad al exportar el JSON.";
    return;
  }

  assignmentTitleInput.value = file.name.replace(/\.[^.]+$/, "") || "Untitled Assignment";
  titleHelp.textContent = "Puedes ajustar el título sugerido por el TXT antes de exportar.";
}

function showMessage(text, type) {
  message.textContent = text;
  message.dataset.state = type;
}

function clearMessage() {
  message.textContent = "";
  message.dataset.state = "";
}

async function populateTextFromFile(file) {
  const content = await file.text();
  assignmentTextArea.value = content;
}

async function handleTextFileChange() {
  updateTitlePreview();
  const file = assignmentTextFileInput.files?.[0];

  if (!file) {
    return;
  }

  try {
    await populateTextFromFile(file);
    clearMessage();
  } catch (_error) {
    showMessage("No fue posible leer el archivo TXT seleccionado.", "error");
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  clearMessage();

  const selectedCodeFiles = Array.from(codeFilesInput.files || []);
  if (selectedCodeFiles.length === 0) {
    showMessage("Debes seleccionar al menos un archivo de código.", "error");
    return;
  }

  const detected = getDetectedLanguage(selectedCodeFiles);
  if (detected.error) {
    showMessage(detected.error, "error");
    return;
  }

  const formData = new FormData(form);
  submitButton.disabled = true;
  submitButton.textContent = "Generando...";

  try {
    const response = await fetch("/export", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.error || "No fue posible exportar el archivo JSON.");
    }

    const blob = await response.blob();
    const disposition = response.headers.get("content-disposition") || "";
    const matched = disposition.match(/filename="([^"]+)"/i);
    const fileName = matched ? matched[1] : "onlinegdb-assignment.json";
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);

    showMessage("El archivo JSON se generó correctamente.", "success");
  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Exportar JSON";
  }
}

codeFilesInput.addEventListener("change", updateFileSummary);
assignmentTextFileInput.addEventListener("change", handleTextFileChange);
form.addEventListener("submit", handleSubmit);
