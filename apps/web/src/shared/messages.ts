export const messages = {
  app: {
    stack: "React + Mantine",
    title: "Frontend template",
    description:
      "This app composes Mantine components and orchestrates data with framework-agnostic application machines.",
    rootNotFound: "Application root not found.",
  },
  todos: {
    titleLabel: "Todo title",
    titlePlaceholder: "Ship the frontend application layer",
    create: "Create todo",
    load: "Load todos",
    createFailed: "Unable to create todo.",
    loadFailed: "Unable to load todos.",
    apiUnavailable: "Todo API is unavailable.",
    apiInvalidResponse: "Todo API returned an invalid response.",
  },
} as const;
