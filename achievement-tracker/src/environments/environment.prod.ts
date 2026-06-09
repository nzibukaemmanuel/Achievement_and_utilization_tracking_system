const getGraphqlUrl = (): string => {
  const host = globalThis.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') {
    return 'http://localhost:8080/graphql';
  }
  const backendHost = host.replace('-frontend', '-backend');
  return `https://${backendHost}/graphql`;
};

const getSsoBaseUrl = (): string => {
  const host = globalThis.location.hostname;
  // Staging frontend has its own SSO instance; all other hosts use the default.
  if (host.includes('-staging')) {
    return 'https://amalitech-sso-stage.amalitech-dev.net';
  }
  return 'https://amalitech-sso-stage.amalitech-dev.net';
};

export const environment = {
  ssoBaseUrl: getSsoBaseUrl(),
  graphqlUrl: getGraphqlUrl(),
};
