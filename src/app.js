const path = require("path");
const express = require("express");
const multer = require("multer");
const {
  buildAssignmentPayload,
  getExportFileName,
} = require("./assignment");

function createApp() {
  const app = express();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      files: 25,
      fileSize: 2 * 1024 * 1024,
    },
  });

  app.use(express.static(path.join(__dirname, "..", "public")));

  app.get("/", (_req, res) => {
    res.sendFile(path.join(__dirname, "..", "public", "index.html"));
  });

  app.post(
    "/export",
    upload.fields([
      { name: "codeFiles", maxCount: 20 },
      { name: "assignmentTextFile", maxCount: 1 },
    ]),
    (req, res) => {
      try {
        const codeFiles = req.files?.codeFiles || [];
        const textFile = req.files?.assignmentTextFile?.[0] || null;
        const assignmentText = req.body.assignmentText || "";
        const assignmentTitle = req.body.assignmentTitle || "";
        const mainFileName = req.body.mainFileName || "";
        const payload = buildAssignmentPayload({
          codeFiles,
          assignmentText,
          assignmentTitle,
          mainFileName,
          textFile,
        });

        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="${getExportFileName(
            payload.assignment.title
          )}"`
        );
        res.status(200).send(JSON.stringify(payload, null, 2));
      } catch (error) {
        res.status(400).json({
          error: error.message || "No fue posible generar el archivo JSON.",
        });
      }
    }
  );

  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({
        error: `Error al cargar archivos: ${err.message}`,
      });
    }

    return res.status(500).json({
      error: "Ocurrió un error inesperado al procesar la solicitud.",
    });
  });

  return app;
}

module.exports = {
  createApp,
};
