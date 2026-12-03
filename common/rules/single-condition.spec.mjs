import singleCondition from "./single-condition.mjs";
import { createRuleTester } from "../testing.mjs";

const conditionChain = code => ({
  code,
  errors: [
    {
      messageId: "conditionChain"
    }
  ]
});

const unnamedCombination = code => ({
  code,
  errors: [
    {
      messageId: "unnamedCombination"
    }
  ]
});

const namedChain = code => ({
  code,
  errors: [
    {
      messageId: "namedChain"
    }
  ]
});

const cases = {
  valid: [
    "if (isReady) start();",
    "const isReady = [hasOrder, !isClosed].every(Boolean);\nif (isReady) start();",
    "const canRetry = [isTimeout, isNetwork].some(Boolean);",
    "if (items.every(isValid)) save();",
    "if ([price, fee].some(value => value > limit)) warn();",
    "const label = isPaid ? 'paid' : 'open';",
    "while (hasNext) next();",
    "const name = user.name ?? fallback;",
    "if (value ?? fallback) start();",
    "const total = price && quantity;",
    "const view = isOpen && render();",
    "const flags = { label: isPaid || fallback };",
    "for (let index = 0; index < size; index++) step();"
  ],
  invalid: [
    conditionChain("if (hasOrder && !isClosed) start();"),
    conditionChain("if (isTimeout || isNetwork) retry();"),
    conditionChain("if (!(hasOrder && isPaid)) stop();"),
    conditionChain("const label = isPaid && isSent ? 'done' : 'open';"),
    conditionChain("while (hasNext && isRunning) next();"),
    conditionChain("do { next(); } while (hasNext || isForced);"),
    conditionChain("for (let index = 0; index < size && isRunning; index++) step();"),
    unnamedCombination("if ([hasOrder, isPaid].every(Boolean)) ship();"),
    unnamedCombination("const label = [isPaid, isSent].some(Boolean) ? 'done' : 'open';"),
    unnamedCombination("while (![hasNext, isRunning].every(Boolean)) wait();"),
    namedChain("const isReady = hasOrder && !isClosed;"),
    namedChain("const shouldNotify = isNew || isChanged;"),
    namedChain("let canSend = !(isMuted || isBlocked);"),
    namedChain("isReady = hasOrder && !isClosed;"),
    namedChain("state.isOpen = isPaid || isFree;"),
    namedChain("class Order { isOpen = isPaid || isFree; }"),
    namedChain("const flags = { isOpen: isPaid || isFree };")
  ]
};

createRuleTester().run("architecture/single-condition", singleCondition, cases);
