# Glossary

The words of the domain, as the code and the API use them. One term per
concept, no synonyms. A new module adds its terms here.

## Todos (sample module)

| Term | Meaning | In code |
| :-- | :-- | :-- |
| **Todo** | A task someone wants to do. The module's only aggregate. | `Todo` |
| **Title** | What the todo is about: trimmed text of 1 to 120 characters. | `TodoTitle`, `TODO_TITLE_MAX_LENGTH` |
| **Open** | A todo not completed yet. Every todo starts open. | `completed: false` |
| **Complete** | To mark an open todo as done. A todo is completed once. | `CompleteTodoUseCase`, `Todo.complete` |
| **Completed at** | When the todo was completed; empty while open. | `updatedAt` |
| **Version** | How many times the stored todo was written; guards against concurrent updates. | `version` |
| **Page** | A slice of todos, most recent first: a size (`limit`) and a start (`offset`). | `TodoPage` |

## Shared

| Term | Meaning | In code |
| :-- | :-- | :-- |
| **Problem** | An error response in RFC 9457 form; its `type` is the stable code. | `ProblemDetails`, `todoProblems` |
| **Field error** | One invalid input field inside a `request/invalid` problem. | `FieldError` |
| **Clock** | The source of the current time, controllable in tests. | `Clock` |
| **Persistence** | Where aggregates are stored: `memory` or `postgres`. | `PERSISTENCE` |
