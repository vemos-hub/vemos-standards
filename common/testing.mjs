import { describe, it } from "node:test";
import path from "node:path";
import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

export const repoRoot = path.resolve(import.meta.dirname, "../..");

export const inRepo = relativePath => path.join(repoRoot, relativePath);

export const createRuleTester = () =>
  new RuleTester({
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaFeatures: {
          jsx: true
        }
      }
    }
  });
