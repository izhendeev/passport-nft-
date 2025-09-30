import {
  ApolloClient,
  ApolloProvider,
  HttpLink,
  InMemoryCache,
  split,
} from "@apollo/client";
import React from "react";
import { GraphQLWsLink } from "@apollo/client/link/subscriptions";
import { createClient } from "graphql-ws";
import { getMainDefinition } from "@apollo/client/utilities";

const getBaseUrls = (port) => {
  const httpBase = process.env.REACT_APP_LINERA_HTTP ?? `http://localhost:${port}`;
  const wsBase = process.env.REACT_APP_LINERA_WS ?? `ws://localhost:${port}`;
  return { httpBase, wsBase };
};

function GraphQLProvider({ chainId, applicationId, port, children }) {
  const client = apolloClient(chainId, applicationId, port);
  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}

function apolloClient(chainId, applicationId, port) {
  const { httpBase, wsBase } = getBaseUrls(port);

  const wsLink = new GraphQLWsLink(
    createClient({
      url: `${wsBase.replace(/\/$/u, "")}/ws`,
    })
  );

  const httpLink = new HttpLink({
    uri: `${httpBase.replace(/\/$/u, "")}/chains/${chainId}/applications/${applicationId}`,
  });

  const splitLink = split(
    ({ query }) => {
      const definition = getMainDefinition(query);
      return (
        definition.kind === "OperationDefinition" &&
        definition.operation === "subscription"
      );
    },
    wsLink,
    httpLink
  );

  return new ApolloClient({
    link: splitLink,
    cache: new InMemoryCache(),
  });
}

export default GraphQLProvider;
