import {
  Badge,
  Button,
  Card,
  Code,
  Container,
  createTheme,
  type MantineColorsTuple,
  MantineProvider,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import "@mantine/core/styles.css";
import { StrictMode, type SubmitEvent, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

import { useCreateTodoMachine } from "./features/todos/use-create-todo-machine";
import { useTodoListMachine } from "./features/todos/use-todo-list-machine";
import { formatDateTime } from "./shared/formatters";
import messages from "./shared/messages/en.json";

const customColor: MantineColorsTuple = [
  "#f6eeff",
  "#e7d9f7",
  "#cab1ea",
  "#ad86dd",
  "#9462d2",
  "#854bcb",
  "#7d3fc9",
  "#6b31b2",
  "#5f2ba0",
  "#52238d",
];

const theme = createTheme({
  colors: {
    customColor,
  },
  primaryColor: "customColor",
  defaultRadius: "md",
  cursorType: "pointer",
});

function App() {
  const [todoListSnapshot, sendTodoListEvent] = useTodoListMachine();
  const [createTodoSnapshot, sendCreateTodoEvent] = useCreateTodoMachine();
  const [todoTitle, setTodoTitle] = useState("");

  useEffect(() => {
    sendTodoListEvent({ type: "TODOS.LOAD" });
  }, [sendTodoListEvent]);

  useEffect(() => {
    if (!createTodoSnapshot.matches("succeeded")) {
      return;
    }

    setTodoTitle("");
    sendTodoListEvent({ type: "TODOS.LOAD" });
    sendCreateTodoEvent({ type: "TODO.RESET" });
  }, [createTodoSnapshot, sendCreateTodoEvent, sendTodoListEvent]);

  const todos = todoListSnapshot.context.todos;
  const isLoading = todoListSnapshot.hasTag("loading");
  const isSubmitting = createTodoSnapshot.hasTag("submitting");
  const errorCode = todoListSnapshot.context.errorCode;
  const createTodoErrorCode = createTodoSnapshot.context.errorCode;

  function submitTodo(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    sendCreateTodoEvent({
      type: "TODO.CREATE",
      title: todoTitle,
    });
  }

  return (
    <MantineProvider theme={theme}>
      <Container py="xl" size="sm">
        <Stack gap="md">
          <Badge variant="light">{messages.app.stack}</Badge>
          <Title order={1}>{messages.app.title}</Title>
          <Text c="dimmed">{messages.app.description}</Text>

          <Card withBorder>
            <form onSubmit={submitTodo}>
              <Stack gap="sm">
                <TextInput
                  label={messages.todos.titleLabel}
                  onChange={(event) => setTodoTitle(event.currentTarget.value)}
                  placeholder={messages.todos.titlePlaceholder}
                  value={todoTitle}
                />
                <Button loading={isSubmitting} type="submit">
                  {messages.todos.create}
                </Button>
                {createTodoErrorCode !== null ? (
                  <Text c="red" size="sm">
                    {messages.todos.errors[createTodoErrorCode]}
                  </Text>
                ) : null}
              </Stack>
            </form>
          </Card>

          <Card withBorder>
            <Stack gap="sm">
              <Button
                loading={isLoading}
                onClick={() => sendTodoListEvent({ type: "TODOS.LOAD" })}
                variant="light"
              >
                {messages.todos.load}
              </Button>
              {errorCode !== null ? (
                <Text c="red" size="sm">
                  {messages.todos.errors[errorCode]}
                </Text>
              ) : null}
            </Stack>
          </Card>

          <Card withBorder>
            <Code block>
              {JSON.stringify(
                todos.map((todo) => ({
                  ...todo,
                  createdAt: formatDateTime(todo.createdAt),
                  updatedAt:
                    todo.updatedAt === null
                      ? null
                      : formatDateTime(todo.updatedAt),
                })),
                null,
                2,
              )}
            </Code>
          </Card>
        </Stack>
      </Container>
    </MantineProvider>
  );
}

const rootElement = document.querySelector("#app");

if (rootElement === null) {
  document.body.textContent = messages.app.rootNotFound;
} else {
  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
