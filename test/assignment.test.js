const test = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");
const {
  DEFAULT_TITLE,
  buildAssignmentPayload,
  detectLanguage,
  getExportFileName,
  normalizeCodeFiles,
  orderCodeFiles,
  resolveAssignmentContent,
  resolveAssignmentTitle,
} = require("../src/assignment");

function createFile(name, content) {
  return {
    originalname: name,
    buffer: Buffer.from(content, "utf8"),
  };
}

test("detectLanguage resolves supported extensions", () => {
  assert.equal(detectLanguage("Main.java"), "java");
  assert.equal(detectLanguage("solver.py"), "python");
  assert.equal(detectLanguage("index.js"), "javascript");
  assert.equal(detectLanguage("main.c"), "c");
  assert.equal(detectLanguage("main.cpp"), "cpp");
});

test("detectLanguage rejects unsupported extensions", () => {
  assert.throws(
    () => detectLanguage("notes.txt"),
    /no está soportada/i
  );
});

test("normalizeCodeFiles preserves file metadata for one language", () => {
  const files = normalizeCodeFiles([
    createFile("Main.java", "class Main {}"),
    createFile("Utils.java", "class Utils {}"),
  ]);

  assert.equal(files.length, 2);
  assert.deepEqual(files[0], {
    name: "Main.java",
    content: "class Main {}",
    language: "java",
  });
});

test("normalizeCodeFiles rejects mixed languages", () => {
  assert.throws(
    () =>
      normalizeCodeFiles([
        createFile("Main.java", "class Main {}"),
        createFile("script.py", "print('hello')"),
      ]),
    /mismo lenguaje/i
  );
});

test("orderCodeFiles moves selected main file to the first position", () => {
  const files = [
    { name: "Helper.java" },
    { name: "Main.java" },
    { name: "Utils.java" },
  ];

  assert.deepEqual(orderCodeFiles(files, "Main.java").map((file) => file.name), [
    "Main.java",
    "Helper.java",
    "Utils.java",
  ]);
});

test("orderCodeFiles rejects a main file that was not uploaded", () => {
  assert.throws(
    () => orderCodeFiles([{ name: "Main.java" }], "Missing.java"),
    /principal seleccionada/i
  );
});

test("resolveAssignmentTitle uses manual title before txt filename", () => {
  assert.equal(
    resolveAssignmentTitle(createFile("MiEjercicio.txt", "Texto"), "Titulo manual"),
    "Titulo manual"
  );
  assert.equal(resolveAssignmentTitle(createFile("MiEjercicio.txt", "Texto"), ""), "MiEjercicio");
  assert.equal(resolveAssignmentTitle(null, "Titulo manual"), "Titulo manual");
  assert.equal(resolveAssignmentTitle(null, ""), DEFAULT_TITLE);
});

test("resolveAssignmentContent prefers textarea text over txt content", () => {
  const textFile = createFile("statement.txt", "Texto desde archivo");

  assert.equal(
    resolveAssignmentContent("Texto manual", textFile),
    "Texto manual"
  );
  assert.equal(resolveAssignmentContent("", textFile), "Texto desde archivo");
});

test("buildAssignmentPayload matches Online GDB structure", () => {
  const payload = buildAssignmentPayload({
    codeFiles: [
      createFile("Main.java", "class Main { public static void main(String[] args) {} }"),
      createFile("Helper.java", "class Helper {}"),
    ],
    assignmentText: "Resuelve el ejercicio",
    assignmentTitle: "",
    mainFileName: "Helper.java",
    textFile: createFile("Testtexto.txt", "Texto base"),
  });

  assert.equal(payload.version, 1);
  assert.equal(payload.assignment.title, "Testtexto");
  assert.equal(payload.assignment.content, "Resuelve el ejercicio");
  assert.equal(payload.assignment.language, "java");
  assert.equal(payload.assignment.eval_method, "manual");
  assert.deepEqual(JSON.parse(payload.assignment.code_template), [
    {
      name: "Helper.java",
      content: "class Helper {}",
      readonly_ranges: [],
    },
    {
      name: "Main.java",
      content: "class Main { public static void main(String[] args) {} }",
      readonly_ranges: [],
    },
  ]);
});

test("getExportFileName generates a safe json filename", () => {
  assert.equal(getExportFileName("Mi Ejercicio 01"), "mi-ejercicio-01.json");
  assert.equal(getExportFileName(""), "onlinegdb-assignment.json");
});

test("buildAssignmentPayload uses manual title when no txt is imported", () => {
  const payload = buildAssignmentPayload({
    codeFiles: [createFile("main.py", "print('hello')")],
    assignmentText: "Resuelve el ejercicio",
    assignmentTitle: "Ejercicio manual",
    mainFileName: "",
    textFile: null,
  });

  assert.equal(payload.assignment.title, "Ejercicio manual");
});

test("POST /export returns a downloadable Online GDB json", async () => {
  const app = createApp();
  const server = app.listen(0);

  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });

  const address = server.address();
  const formData = new FormData();

  formData.set(
    "codeFiles",
    new Blob(["print('hello')"], { type: "text/plain" }),
    "main.py"
  );
  formData.set(
    "assignmentTextFile",
    new Blob(["Statement from file"], { type: "text/plain" }),
    "EjercicioUno.txt"
  );
  formData.set("assignmentText", "Enunciado final");
  formData.set("assignmentTitle", "Titulo manual");

  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/export`, {
      method: "POST",
      body: formData,
    });

    assert.equal(response.status, 200);
    assert.match(
      response.headers.get("content-disposition") || "",
      /titulo-manual\.json/i
    );

    const payload = await response.json();
    assert.equal(payload.assignment.language, "python");
    assert.equal(payload.assignment.title, "Titulo manual");
    assert.equal(payload.assignment.content, "Enunciado final");
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });
  }
});

test("POST /export uses manual title when there is no txt file", async () => {
  const app = createApp();
  const server = app.listen(0);

  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });

  const address = server.address();
  const formData = new FormData();

  formData.set(
    "codeFiles",
    new Blob(["class Main {}"], { type: "text/plain" }),
    "Main.java"
  );
  formData.set("assignmentText", "Enunciado final");
  formData.set("assignmentTitle", "Titulo desde formulario");

  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/export`, {
      method: "POST",
      body: formData,
    });

    assert.equal(response.status, 200);
    const payload = await response.json();
    assert.equal(payload.assignment.title, "Titulo desde formulario");
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });
  }
});
