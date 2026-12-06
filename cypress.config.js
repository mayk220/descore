import { defineConfig } from "cypress";

process.env.VITE_COVERAGE = "true";

function setupCoverage(suite) {
  return async (on, config) => {
    process.env.COVERAGE_SUITE = suite;
    const { default: codeCoverageTask } = await import("@cypress/code-coverage/task");
    codeCoverageTask(on, config);
    return config;
  };
}

export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:4173",
    specPattern: "cypress/e2e/**/*.cy.{js,jsx}",
    supportFile: "cypress/support/e2e.js",
    setupNodeEvents: setupCoverage("e2e"),
  },
  component: {
    devServer: {
      framework: "react",
      bundler: "vite",
    },
    specPattern: "cypress/component/**/*.cy.{js,jsx}",
    supportFile: "cypress/support/component.js",
    setupNodeEvents: setupCoverage("component"),
  },
});
