import { defineConfig } from "drizzle-kit";

export default defineConfig({
    dialect: "sqlite",
    schema: "./src/contexts/**/external/persistence/*.schema.ts",
    out: "./migrations",
    strict: true,
});
