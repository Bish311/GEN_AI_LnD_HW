import { appendTurn, getHistory } from "@/features/tutor/map-memory";
import { appendSharedTurn, sharedHistory } from "@/features/tutor/shared-array-memory";
import { buildTurn, type StoredMessage } from "@/features/tutor/turn";

type Messages = ReturnType<typeof buildTurn>;

type Stage = {
  history: (id: string) => StoredMessage[];
  save: (id: string, prompt: string, answer: string) => void;
};

const stateless: Stage = { history: () => [], save: () => {} };
const sharedArray: Stage = {
  history: () => sharedHistory,
  save: (_id, prompt, answer) => appendSharedTurn(prompt, answer),
};
const map: Stage = { history: getHistory, save: appendTurn };

function fakeModel(messages: Messages): string {
  return `(fake reply to "${messages.at(-1)?.content}")`;
}

function print(title: string, messages: Messages): void {
  process.stdout.write(`\n${title}\nMessage count: ${messages.length}\n`);
  for (const { role, content } of messages) process.stdout.write(`  ${role.padEnd(9)} ${content}\n`);
}

function send(title: string, stage: Stage, id: string, prompt: string): void {
  const messages = buildTurn(stage.history(id), prompt);
  print(title, messages);
  stage.save(id, prompt, fakeModel(messages));
}

const statement = "My preferred language is JavaScript.";
const question = "Which language do I prefer?";

send("Stateless: chat-a, turn one", stateless, "chat-a", statement);
send("Stateless: chat-a, turn two", stateless, "chat-a", question);

send("Shared array: chat-a, turn one", sharedArray, "chat-a", statement);
send("Shared array: turn two comes from chat-b, after chat-a", sharedArray, "chat-b", question);

send("Map: chat-a, turn one", map, "chat-a", statement);
send("Map: chat-b, turn one", map, "chat-b", "My preferred language is Python.");
send("Map: chat-a, turn two, after chat-b has also spoken", map, "chat-a", question);
