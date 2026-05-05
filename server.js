const { createApp } = require("./src/app");

const port = process.env.PORT || 3000;
const app = createApp();

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}

module.exports = app;
