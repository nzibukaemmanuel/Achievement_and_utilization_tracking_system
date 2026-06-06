const getGraphqlUrl = (): string => {
  const host = globalThis.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') {
    return 'http://localhost:8080/graphql';
  }
  const backendHost = host.replace('-frontend', '-backend');
  return `https://${backendHost}/graphql`;
};

export const environment = {
  ssoBaseUrl: 'https://amalitech-sso.amalitech-dev.net',
  graphqlUrl: getGraphqlUrl(),
};
