import "@cypress/code-coverage/support";

beforeEach(() => {
  cy.intercept("GET", "**/games", { body: [] });
  cy.intercept("GET", "**/franchises/me", { body: { franchises: [] } });
});
