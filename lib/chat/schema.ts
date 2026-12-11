import { z } from "zod";
import { services } from "@/config/services";
import { MAX_USER_MESSAGE } from "./guardrails";

export const serviceIds = services.map((s) => s.slug) as [string, ...string[]];

export const chatRequestSchema = z.object({
  sessionId: z.uuid(),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(1200) }))
    .min(1)
    .max(60)
    .refine((m) => m[0]?.role === "user" && m[m.length - 1]?.role === "user", "Conversation must start and end with a visitor message.")
    .refine((m) => m.every((x, i) => i === 0 || x.role !== m[i - 1]!.role), "Messages must alternate.")
    .refine((m) => m.every((x) => x.role !== "user" || x.content.length <= MAX_USER_MESSAGE), "Message too long."),
});

export const suggestInputSchema = z.object({
  services: z.array(z.enum(serviceIds)).min(1).max(4),
  summary: z.string().trim().min(1).max(1200),
});
