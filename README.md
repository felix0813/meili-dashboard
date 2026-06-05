# Meili Dashboard

A lightweight web GUI for [Meilisearch](https://www.meilisearch.com/), similar to Kibana for Elasticsearch. Built with React 19 + Vite.

## Features

- **Connection Manager** — connect to any Meilisearch instance (host + API key), persisted in localStorage
- **Dashboard** — overview of database size, last update, and all indexes with document counts
- **Index Browser** — browse documents in any index with pagination and full-text search
- **Dark mode** — automatic light/dark theme based on system preference

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:5173, enter your Meilisearch host and API key, then click **Connect**.

## Build

```bash
npm run build    # outputs to dist/
npm run preview  # preview the production build
```
