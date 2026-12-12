describe('History & Activities Integration Tests', () => {
  const mockUser = {
    user: {
      id: 1,
      name: 'Kofi Mensah',
      email: 'kofi@example.com',
      referenceEmail: 'kofi@company.com',
      roleId: 2,
      roleName: 'user',
    },
    availability: {
      startDate: '2026-01-01',
      endDate: '2026-12-31',
    },
  };

  beforeEach(() => {
    cy.on('window:before:load', (win) => {
      win.localStorage.setItem('token', 'mock-token-xyz');
      win.localStorage.setItem('refreshToken', 'mock-refresh-xyz');
      win.localStorage.setItem('user', JSON.stringify(mockUser));
    });
    window.localStorage.setItem('token', 'mock-token-xyz');
    window.localStorage.setItem('refreshToken', 'mock-refresh-xyz');
    window.localStorage.setItem('user', JSON.stringify(mockUser));

    // Mock auth refresh so ProtectedRoute does not wait on remote API
    cy.intercept('POST', '**/auth/refresh**', {
      statusCode: 200,
      body: {
        accessToken: 'mock-token-xyz',
        refreshToken: 'mock-refresh-xyz',
        user: mockUser.user,
      },
    }).as('refreshToken');

    // Mock weekly selections history
    cy.intercept('GET', '**/meal-selections/user/**', {
      statusCode: 200,
      body: [],
    }).as('getUserHistory');

    // Mock active week menu schedule
    cy.intercept('GET', '**/week-menu-schedules/**', {
      statusCode: 200,
      body: {
        id: 1,
        menuId: 10,
        week: 34,
        year: 2026,
        menu: { id: 10, title: 'Weekly Special Menu', isActive: true },
      },
    }).as('getSchedule');
  });

  it('renders user activities dashboard with action cards', () => {
    cy.visit('/activities');

    cy.contains(/Select Meal|Weekly Meal|Activities/i).should('exist');
    cy.contains(/History/i).should('exist');
    cy.contains(/Preset/i).should('exist');
  });

  it('navigates to meal history page', () => {
    cy.visit('/history');

    cy.contains(/History|Past Meals/i).should('exist');
  });
});
