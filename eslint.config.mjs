import { config } from "@remotion/eslint-config-flat";

export default [
  ...config,
  {
    files: ["render-server.cjs"],
    languageOptions: {
      globals: {
        require: "readonly",
        __dirname: "readonly",
        console: "readonly",
        process: "readonly",
      },
    },
    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  },
];
