const suite = globalThis.process.env.COVERAGE_SUITE === "e2e" ? "e2e" : "component";

module.exports = {
  all: true,
  include: ["src/**/*.{js,jsx}"],
  exclude: ["src/main.jsx"],
  reporter: ["text", "html"],
  "report-dir": `coverage/${suite}`,
  "temp-dir": `.nyc_output/${suite}`,
};
