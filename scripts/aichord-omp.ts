// aichord's hooks for omp (oh-my-pi). `aichord launch` loads this file into an omp session with `-e`.
//
// omp's hooks are extension handlers in its own process, not shell commands, so each handler here runs
// `aichord hook omp <event>` with the event as JSON on stdin, and turns the JSON it prints (Claude Code's hook
// format) into omp's own return values. The session also opens a Unix socket that speaks Claude Code's message
// socket protocol (an auth frame with a token, then a user frame), so aichord wakes an idle omp agent the way it
// wakes Claude Code: `pi.sendUserMessage` starts a turn when the agent is idle.
//
// omp also loads this file into its task subagents, with hasUI false (packages/coding-agent/src/task/executor.ts),
// so every handler returns at once outside the main session: a subagent never records prompts or takes the socket.

import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { chmodSync, unlinkSync } from "node:fs";
import { createServer, type Server } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HOOK_SECONDS = 60;

export default function aichord(pi: any) {
	const command = process.env.AICHORD_HOOK_CMD;
	if (!command || !process.env.AICHORD_AGENT) return; // only in sessions `aichord launch` started

	let server: Server | undefined;
	let socketPath = "";
	const token = randomBytes(16).toString("hex");
	let pending = ""; // the start note, shown with the next prompt (session_start can't add context itself)

	function hook(event: string, data: Record<string, unknown>): Promise<Record<string, any>> {
		return new Promise((resolve) => {
			let out = "";
			let child;
			try {
				child = spawn("/bin/sh", ["-c", `${command} hook omp ${event}`], { stdio: ["pipe", "pipe", "ignore"] });
			} catch {
				return resolve({});
			}
			const timer = setTimeout(() => child.kill(), HOOK_SECONDS * 1000);
			child.stdout.on("data", (chunk: Buffer) => (out += chunk.toString()));
			child.on("error", () => {
				clearTimeout(timer);
				resolve({});
			});
			child.on("close", () => {
				clearTimeout(timer);
				try {
					resolve(out.trim() ? JSON.parse(out) : {});
				} catch {
					resolve({});
				}
			});
			child.stdin.on("error", () => {});
			child.stdin.end(JSON.stringify({ ...data, socket: socketPath, socket_token: token }));
		});
	}

	const context = (out: Record<string, any>): string => out?.hookSpecificOutput?.additionalContext || "";

	function textOf(message: any): string {
		const content = message?.content;
		if (typeof content === "string") return content;
		if (!Array.isArray(content)) return "";
		return content
			.filter((b: any) => b?.type === "text" && typeof b.text === "string")
			.map((b: any) => b.text)
			.join("\n");
	}

	function wake(raw: string): void {
		// Frames as aichord's claude_post sends them: {"type":"auth","token":...} then {"type":"user","message":{"content":...}}
		const frames = raw
			.split("\n")
			.filter((line) => line.trim())
			.map((line) => {
				try {
					return JSON.parse(line);
				} catch {
					return {};
				}
			});
		if (frames[0]?.type !== "auth" || frames[0]?.token !== token) return;
		for (const f of frames.slice(1)) {
			const text = f?.type === "user" ? f?.message?.content : undefined;
			if (typeof text === "string" && text) pi.sendUserMessage(text).catch(() => {});
		}
	}

	function openSocket(): void {
		if (server) return;
		socketPath = join(tmpdir(), `aichord-omp-${process.pid}-${randomBytes(3).toString("hex")}.sock`);
		server = createServer((conn) => {
			let raw = "";
			conn.setEncoding("utf8");
			conn.on("data", (chunk: string) => (raw += chunk));
			conn.on("end", () => {
				try {
					wake(raw);
				} catch {}
				conn.end();
			});
			conn.on("error", () => {});
		});
		server.on("error", () => {});
		server.listen(socketPath, () => {
			try {
				chmodSync(socketPath, 0o600);
			} catch {}
		});
		server.unref(); // never keeps omp running after the user quits
	}

	const sid = (ctx: any): string => ctx?.sessionManager?.getSessionId?.() || "";

	pi.on("session_start", async (_event: any, ctx: any) => {
		if (!ctx.hasUI) return;
		openSocket();
		pending = context(await hook("session_start", { session_id: sid(ctx), source: "startup" }));
	});

	pi.on("session_switch", async (event: any, ctx: any) => {
		if (!ctx.hasUI) return;
		const source = event?.reason === "new" ? "clear" : "resume";
		pending = context(await hook("session_start", { session_id: sid(ctx), source }));
	});

	pi.on("before_agent_start", async (event: any, ctx: any) => {
		if (!ctx.hasUI) return;
		const text = [pending, context(await hook("before_agent_start", { session_id: sid(ctx), prompt: event?.prompt || "" }))]
			.filter(Boolean)
			.join("\n\n");
		pending = "";
		return text ? { message: { customType: "aichord", content: text, display: true, attribution: "agent" } } : undefined;
	});

	pi.on("tool_result", async (event: any, ctx: any) => {
		if (!ctx.hasUI) return;
		const text = context(await hook("tool_result", { session_id: sid(ctx), tool_name: event?.toolName || "" }));
		return text ? { additionalContext: text } : undefined;
	});

	pi.on("session_stop", async (event: any, ctx: any) => {
		if (!ctx.hasUI) return;
		const out = await hook("session_stop", {
			session_id: event?.session_id || sid(ctx),
			last_assistant_message: textOf(event?.last_assistant_message),
		});
		return out?.decision === "block" && out?.reason ? { decision: "block", reason: out.reason } : undefined;
	});

	pi.on("session_compact", async (_event: any, ctx: any) => {
		if (!ctx.hasUI) return;
		await hook("session_compact", { session_id: sid(ctx) });
	});

	pi.on("session_shutdown", async (_event: any, ctx: any) => {
		if (!ctx.hasUI) return;
		server?.close();
		try {
			if (socketPath) unlinkSync(socketPath);
		} catch {}
		await hook("session_shutdown", { session_id: sid(ctx) });
	});
}
