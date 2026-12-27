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

function send(stage: Stage, id: string, prompt: string): Messages {
  const messages = buildTurn(stage.history(id), prompt);
  stage.save(id, prompt, fakeModel(messages));
  return messages;
}

function print(title: string, messages: Messages): void {
  process.stdout.write(`\n${title}\nMessage count: ${messages.length}\n`);
  for (const { role, content } of messages) process.stdout.write(`  ${role.padEnd(9)} ${content}\n`);
}

const statement = "My preferred language is JavaScript.";
const question = "Which language do I prefer?";

send(stateless, "chat-a", statement);
print("Stateless: chat-a, turn two", send(stateless, "chat-a", question));

send(sharedArray, "chat-a", statement);
print("Shared array: turn two comes from chat-b, after chat-a", send(sharedArray, "chat-b", question));

send(map, "chat-a", statement);
send(map, "chat-b", "My preferred language is Python.");
print("Map: chat-a, turn two, after chat-b has also spoken", send(map, "chat-a", question));
