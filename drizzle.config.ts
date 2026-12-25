import { defineConfig } from "drizzle-kit";

export default defineConfig({
    dialect: "sqlite",
    schema: ["./src/contexts/**/external/persistence/*.schema.ts", "./src/packages/external/auth/auth.schema.ts"],
    out: "./migrations",
    strict: true,
});
