Passport NFT DApp (WIP)

An experimental decentralized application for Linera that issues "digital passports" in the form of NFTs and manages them through a web interface. The project aims to evolve into a SocialFi and on-chain score platform, where each passport represents a user’s digital identity that can grow with achievements, ratings, and network connections.

Current Features

Smart contract and service in Rust with PassportNftAbi;

On-chain storage of passports in the Linera network (currently deployed on the public testnet Conway);

Supported operations:

mint — issue a new passport;

transfer — change passport ownership;

addAchievement — add achievements;

addNetwork — link network identifiers;

increaseScore — increase the on-chain score;

GraphQL service via linera service for querying and interacting with the application;

React frontend (web-frontend/) connecting to linera service at http://localhost:8080 (or a custom port).

How to Run Locally

Install Rust and Node.js (recommended Node >= 18).

Build contract and service for wasm32-unknown-unknown, publish the module and create an application instance with linera publish-module and linera create-application.

Run linera service --port 8080 to start the GraphQL wallet service.

Inside web-frontend/, run npm install and then npm start.

Open in the browser a URL of the form:

http://localhost:3000/<CHAIN_ID>?app=<APP_ID>&owner=<OWNER>&port=8080


Values for CHAIN_ID, APP_ID, and OWNER can be obtained with linera wallet show and a GraphQL query like applications(chainId: ...).

Planned Improvements

Automatic achievements triggered by on-chain events and time-based conditions;

AI-generated passport stories (via local LLM) instead of static form input;

Production build of the frontend and deployment.

Status

The project is under active development. Both contract and UI are subject to change without backward compatibility. Issues and pull requests are welcome.
