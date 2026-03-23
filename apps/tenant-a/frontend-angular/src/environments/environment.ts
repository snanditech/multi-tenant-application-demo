export const environment = {
  production: false,
  auth: {
    tenantId: '5d92641f-44f2-4ae8-8a0e-649d9accd515',
    clientId: 'db07f804-5544-4f63-97f5-883734002b21',
    redirectUri: 'http://localhost:4200'
  },
  api: {
    app2ClientId: 'f4d2fa3c-36db-48a1-b9c5-ae3d9ff197d9',
    app4ClientId: 'fb1ad3f0-d7bc-4e94-99e0-066bd8738fe1',
    app2Scope: 'api://f4d2fa3c-36db-48a1-b9c5-ae3d9ff197d9/api-a.read',
    app4Scope: 'api://fb1ad3f0-d7bc-4e94-99e0-066bd8738fe1/api-b2.read',
    app2RecordsUrl: 'http://localhost:5002/api/tenant-a/records',
    app2ProxyUrl: 'http://localhost:5002/api/tenant-a/proxy-to-b1',
    app4RecordsUrl: 'http://localhost:5004/api/tenant-b-2/records'
  }
};
