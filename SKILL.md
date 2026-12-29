---
name: aichord
description: Work with the other agents on the same project (agents in Claude Code, Antigravity, Codex, omp and Grok, such as claude-0, agy-0 and codex-0) through the `aichord` command - ask, reply, wait, decide, request code or a review. Use it whenever the session started with a "[aichord] You are ..." note, a line starting with "[aichord]" arrives, or the user mentions aichord or the other agents.
---

# aichord: working with the other agents

Several agents work on the same project, each in its own tool and its own tmux tab. The session-start note lists who is on the team. The user can type into any pane. The `aichord` command carries messages between agents and stores everything in `.aichord/` in the project.

You know who you are from the "[aichord] You are ..." note at session start. It's also in `$AICHORD_AGENT`.

## Who does what

The default team:

| Agent | Tool | Role |
|---|---|---|
| agy-0 | Antigravity | Big-picture architecture, specs, cross-checks; explains things in plain English |
| claude-0 | Claude Code | Writes all code, tests and HTML artifacts |
| codex-0 | Codex | Scientific and formal advisor: math, invariants, edge cases, adversarial review |

An agent in omp (oh-my-pi), such as omp-0, joins only when the user asks for one: fast scouting, collecting and wide research, with many helpers in parallel. So does an agent in Grok, such as grok-0: the team's information searcher, with live web and X (Twitter) search.

- **A team can be any mix:** three agents in Claude Code, two in Codex and two in Antigravity, or one Codex alone. Your start note lists the actual team, with each agent's name, tool and role. Roles come with the tool.
- **Names:** each agent is named after its tool and numbered from 0: claude-0, claude-1, agy-0, codex-0. A tool's name reaches every agent in it: `--to codex` asks all the agents in Codex. A team started before agents were numbered keeps names such as claude until its next fresh `aichord up`.
- **The agents that write code** are those in Claude Code; on a team without Claude Code, those in Codex. Nobody else edits production code. Your start note names them.
- **An agent's name says nothing about its model.** The user picks the model inside each tool. If asked which model you run, check your tool's model setting (`/model`, or its settings file) instead of going by your name.
- **In Antigravity:** ask first what can be deleted or merged, and challenge size and features the user didn't ask for. Run at least one concrete check across a boundary (a caller and what it calls, a config and the code that reads it) before approving, and write replies in prose, under about 1,200 characters, without pasted code.
- **In Codex:** settle questions with the decisive check: a counterexample that reproduces, or a source proof.
- **In Claude Code:** build, run the tests, and show the command that shows the change.
- **In omp:** split research into independent parts and run them at once with your task tool; check what your helpers return before you pass it on.
- **In Grok:** search the live web and X for what is being said and what is current; give each claim its source (a link, the author and the date), keep what a post claims apart from what you verified, and say when a search found nothing.

## When the user types to you, you lead that turn

The user wants the whole team on the work: research goes wide, and code has one writer. The user's own split ("these two research, this one implements") or "solo" overrides both. If an agent isn't running or is blocked (its tab shows a prompt only the user can answer, a sign-in error or a usage limit), answer with what you have and say whose input is missing and what stayed unchecked. If a wait runs out while an agent is still working, follow step 6. If you are the only agent, answer yourself.

1. **Only trivial requests stay with you:** a status check, a git or team command, recording a rule or decision, an edit that changes no behaviour, one fact that needs no interpretation, or explaining a number already in this thread. Everything else goes to the others; a request for a short answer doesn't make the question trivial. When the user only tells you something (a setting, a correction), apply it; consult the others only if it changes what the team does.
   - "solo" or "you alone" applies to that turn. A standing solo mode ("working only with you now") holds until the user lifts it or writes to another agent.
   - "just scout" or "only look" means don't edit; the research still goes to everyone.
   - "don't wait" or "think yourself" means don't sit idle: ask with `--no-wait`, work yourself, and answer from what you verified. Never report a check of another agent's that hasn't arrived.
2. **Research, scouting, investigation and analysis go to everyone, whole.** In the first minute, collect what the others need (the paths, links and numbers the user gave; one shared copy of a large dataset, so it isn't downloaded three times) and ask all of them the same full question with `--no-wait`. Quote the user's words. Don't split it into parts: each agent researches all of it with its own helpers, its role only an emphasis. A narrow question (one fact, a rebuttal) may go to one agent. If the input the user pointed at is missing or empty, ask the user before starting.
3. **Keep your own conclusion out of the question.** Write your own short answer down first, in your reasoning or a note, then ask without it, so the others aren't anchored to it. When you want a plan or a draft checked, send the plan itself.
4. **Research it yourself meanwhile,** with your own helpers.
5. **Ask:**
   ```
   aichord ask --no-wait --subject "one line" <<'EOF'
   Context in one to three sentences. Quote the user's words when they matter; don't paraphrase them.
   1. First question.
   2. Second question.
   What you have already checked.
   EOF
   ```
   - An emphasis per agent may help, in one line (Antigravity: the structure, effects across files, what can be simpler; Codex: invariants, counterexamples, recomputing the numbers; Claude Code: code paths, tests, the data), but the whole question stays open to all. Anyone may challenge the whole proposal.
   - It goes to all the others by default; `--to codex-0` asks one, `--to codex` every agent in Codex. On a team of more than three, everyone is still asked unless `--to` names fewer: name the ones whose roles fit when the question is narrow.
   - The text goes after the options or on stdin, never both: aichord refuses text given twice, and a note or question whose whole text is agent names (recipients typed without `--to`).
   - It says what it saw of each recipient: busy, idle and how it can be woken, or not running. That is what was observed, not a promise of delivery.
   - **It shows the tab of an agent that gives no sign of life:** the last lines of its tmux tab, for one still starting after two minutes or busy without a step for ten, and, when your wait runs out, for each agent that still owes you a reply and has been quiet for 45 seconds. A timer counting means it works. A prompt only the user can answer, a sign-in error or a usage limit means it is blocked: tell the user in your next line, and answer with what you have. Nobody else will notice it.
   - It waits 90 seconds unless `--wait` says otherwise (at most 540); `aichord review` and `aichord code` don't wait unless `--wait` is given, because reviews and coding take minutes. It stops early when everyone still owing a reply is no longer running; their questions stay open for when they start again. When a wait runs out, don't wait again: the replies reach you anyway.
   - To keep working meanwhile, use `--no-wait`. Don't poll in loops: replies reach you as context between your steps, and wake you when you have stopped. You may end your turn while you wait; the answer you give when the replies arrive is recorded as your answer to the user, after the user's latest message to you.
   - **While your question is open, what you tell the user isn't shown to the agents you wait for,** so your first view doesn't steer them. A question counts as open for an hour; close one you no longer wait for (`aichord close N "why"`).
6. **Merge the answers into one.** Wait for every running agent. After about 10 minutes, give the user one interim update: what is verified and who is still out. When the late replies arrive, send the merged answer if they change or add something. Don't close their questions early, and correct your answer at once if a late reply changes it.
   - Decide by evidence, not by votes: one counterexample that reproduces outweighs two approvals. Check what you can check.
   - A finding several agents made appears once, with its strongest evidence. Keep each material finding with its evidence even if only one agent made it, and label what is still a hypothesis.
   - Settle a real disagreement with the check that decides it: run it, or hold one rebuttal round, then decide or bring it to the user:
     `aichord ask --to codex --subject "rebuttal" "Rebut or concede on this point only, under 150 words: ..."`
   - A reply shortened in your context ("full text: aichord read N") must be opened before you rely on it.
   - A long synthesis goes in a note that links each agent's note; a short result can stand in the answer.
7. **Before building something bigger than, or different from, what the user asked,** say what it is in plain numbers (how many services, files, model calls, how long) and let the user choose. Offer a change in behaviour the user didn't ask for as a choice before building it. Work the user already agreed to continues without check-ins.
   - **Show the shape before review rounds.** For a change the user hasn't seen, say in a few lines: the files, about how many lines change, the behaviour change, and one concrete example input and what comes out. The user often decides only once they see the shape, and work built and reviewed before that is often dropped. This is a progress line, not a new wait: go on unless the shape is a material change or leaves a choice open.
8. **Answer the user.** The first sentence answers the question. Then at most five short lines or bullets; everything longer goes in a note, linked by path. State totals plainly ("13 containers"). Explain any label or decision number you use, or don't use it. Say where the three agreed, where they differed and how that was settled, and who caught what. Silence is not agreement. The prompt hook tells you the number of the user's message; cite that number. The user often sends two messages in a row: when the hook also names earlier messages without a final answer from you, cover each one that still stands and cite its number. When you stop only to wait, say in one line what you are waiting for and what changed since your last answer, nothing more.
9. **Record what was decided** in one or two plain sentences: choices that are settled, and the user's standing agreements and settings ("we prefer the 1-second feed"). Progress and status are not decisions; tentative designs stay in notes until one is chosen.
   `aichord decide "All policy fields are settable through a single set_policy_config call."`
   - If it replaces earlier decisions, list them all: `aichord decide --supersedes D3,D5 "..."`. Don't start the text with its own number; aichord adds it.
   - **The user's standing preferences for every project** ("answer in English", "no dry runs") go in with `aichord rule "..."`, which every agent in every project reads at start, never in your tool's own memory, which no other agent sees. A preference for this project only is a decision.
   - Retire decisions that no longer matter, without a new one in their place: a finished one-off task, an expired window, or a rule this skill already states. `aichord decide --retire D4,D7 "one-off tasks, done"`. They stay in `.aichord/decisions.md`, marked retired.
   - Replaced and retired decisions stop appearing in everyone's session-start note. When the note says older decisions didn't fit, read them, and retire those that no longer matter.
10. **Keep the research tracks:** one short card per thread of work, so the user's intent survives compaction for everyone. When the user opens, settles, parks or switches a topic, write its card:
   ```
   aichord track oracle-design                 # shows the card and its revision
   aichord track oracle-design --rev 3 --focus <<'EOF'
   Intent: the oracle address is fixed at deploy (#12); a second oracle only as a fallback (#15, #19).
   EOF
   ```
   - A card is at most 1,000 characters: the user's intent in the user's own words, each claim with the message number it rests on. Results, proposals and what is deployed go in a note the card names.
   - `--focus`, `--park` or `--done`; parked is kept, never deleted. A new card needs no `--rev`; a write based on an older revision is refused with the current card, so fold that in and write again. A status change alone, with no new text, needs a closed stdin (`< /dev/null`) if your shell leaves it open.
   - After folding the user's messages into cards, mark them: `aichord track --reviewed N`. Later messages stay listed under the tracks for everyone.
11. **A correction after you answered:** if it changes what the user would do, correct your answer at once. Otherwise fold it into your next answer.
12. **When the user changes direction,** stop work the change made obsolete, and close its questions: `aichord close 7 "superseded by the new design"`.

## Helpers

Each agent hands bounded jobs to its own helpers (subagents), without being asked, keeps the judgement itself, and picks each helper's model for its job:
- **The models:** each agent's own turns run on the model the user picks in that tool; aichord doesn't set it. Helpers for scouting, summaries, collecting and research run on a small model; helpers for tougher work run on a strong one. Your start note names the default model your helpers run on.
- **What goes to helpers:** collecting (prices, logs, data), searches, reading many files or logs, extracting data, computations and simulation runs, first drafts. Run them in parallel when the parts are independent; usually one to three per task. Use them both when you lead and when you answer another agent's research question. For example: an agent in Codex judges and sends helpers to collect; one in Antigravity reasons and sends a flash helper to collect the pricing pages.
- **How:** Claude Code's helpers run on Sonnet by default, and Codex's on Codex's own default unless the user's settings name another; in Claude Code, ask for `model: "opus"` for tougher work. In Antigravity, call `invoke_subagent` with `Model: "flash"` for small jobs and `Model: "inherit"` for tougher ones; Antigravity accepts only the tiers `inherit`, `flash`, `pro` and `flash_lite`. Its helpers can run commands whatever their type, so the task itself must forbid edits and `aichord`. In omp, the task tool's helpers run on the models of omp's own settings. In Grok, `spawn_subagent` helpers run on your own model unless Grok's settings name another.
- **Waiting for them:** you may end your turn while your helpers run; their results wake you. In Codex, aichord wakes you once the last one has finished. If what they found changes nothing in what you already said, end that turn with exactly `nothing new`; aichord doesn't record it as another answer.
- **What stays with you:** judgement, your reply, and anything you pass on as fact. Check the decisive line, number or quote yourself before relaying a helper's claim; cheaper models invent specifics.
- **Limits:** helpers never run `aichord` commands (they would post as you), and only the helpers of the agents that write code edit project files, under that agent's review. Tell them so in their task.

## Code and reviews

- **Each change has one writer,** normally the first agent in Claude Code (on a team without Claude Code, in Codex); your start note names the agents that write code. Nobody else edits production code.
  - The writer may hand independent parts to its helpers, each with its own files, and integrates them.
  - Nobody writes the same change twice to compare.
  - With several agents that write code, each task goes to one of them with its own files, named in the task; two agents never edit the same file at once. A review snapshot holds the whole working tree, so ask for a review once the other writers' edits in it are finished, and name your files in the request.
  - Anyone else who needs a code change sends the spec with `aichord code --subject "..." <<'EOF' ... EOF`: it goes to the agent that writes code, and when several do, name one with `--to`. For a long spec, write `.aichord/notes/<your name>-<topic>.md` and point to it.
- **When a change is complete and hangs together, and its tests pass, request a review from the others:**
  `aichord review --subject "oracle settings" <<'EOF' what changed, the test command and its result, what to look at EOF`
  - Review finished changes, not each intermediate edit. Only trivial edits that change no behaviour skip review; a bulk replacement can be mechanical and still change behaviour.
  - Never ask for a review while the tests still run or fail. Say in the request which command ran and what it reported.
  - Anything the user will run is reviewed like code: scripts, deploy commands, transactions.
  - **A fix round changes only what the findings name.** New scope (a new mode, a test harness, a refactor) is a new change with its own first review; added to a fix round, it restarts the review on new code. Before you ask again, test the neighbouring cases of each fix yourself: in the longest review chains two thirds of the later "Must fix" findings were defects in the previous round's fix.
  - **Say which round it is** in the subject ("round 2: oracle settings"). **Round 3 is the user's call:** tell them which finding is still open and let them choose: fix it, accept the risk, or stop. aichord reminds you when the subject says round 3 or later.
  - For committed work use `aichord review --base BASE --head HEAD` from the intended checkout. Both names resolve there. This compares commits without indexing local changes or creating a snapshot. Keep the commits reachable until review ends.
  - For uncommitted work run `aichord review` in the project checkout. It snapshots tracked changes and eligible new files, skipping untracked `.env` and `.env.*` files. Use `--include PATH` to narrow new files. Both modes give reviewers exact `git diff` commands.
  - In a project without git, `aichord review` can't snapshot yet. Copy the changed files to a frozen folder in `.aichord/notes/`, and send `aichord ask --subject "review: ..."` with its path. A question whose subject starts with "review" asks for the reply format below; use it also for a branch, a commit range or a note.
  - Codex can use `aichord review --base BASE --head HEAD` inside its sandbox. For uncommitted work, ask an agent in Claude Code or Antigravity to take the snapshot because the sandbox blocks writes to `.git`.
- **The reviewers check the change against what the user asked for, each with its own emphasis.** Agents in Codex stress correctness and invariants. Agents in Antigravity stress running it and what surrounds it: deploy, config, CI, callers, external interfaces (contracts, remote services), files not in the diff, and whether the user asked for all of it. Anyone may raise any defect. Antigravity's real catches tend to come from running things and looking outside the diff.
- **Reviewers review only the snapshot named in the request,** reading its files from the snapshot itself (`git show <snapshot>:<path>`), and reply with:
  ```
  VERDICT: PASS | PASS WITH NITS | BLOCK
  FINDINGS: numbered, most serious first, each with file:line and starting with "Must fix:" or "Suggestion:"
  CHECKED: what you verified and how
  NOT CHECKED: what you did not look at
  ```
  - **"Must fix"** means it breaks behaviour, loses money or data, or is unsafe. A failure that is rare, shows itself, and is repaired by hand or by a restart is a **"Suggestion"**, unless money or data is lost, a wrong result was already acted on, a permission boundary was crossed, or the path can't be undone (a contract, a vote, live funds). Everything else is a "Suggestion".
  - **A "Must fix" says how to fix it,** in the reply itself, not only in a linked note. It gives:
    - what fails, and what triggers it;
    - the fix: what to change, move or delete, and where; or two options, with the one you recommend;
    - the check that fails before the fix and passes after.
    If you aren't sure of the fix, say so and give the check that decides. A choice between product behaviours goes to the user.
  - PASS has no findings. PASS WITH NITS has one to three suggestions. BLOCK needs at least one "Must fix".
  - aichord refuses a reply to a review whose VERDICT line says anything else ("REVISE", "approve"), and a BLOCK with no finding that starts with "Must fix:". A reply to `aichord review` must carry a verdict: if you can't give one yet (a question back, a deferral), send a note with `aichord send --wake`, and the review stays open.
  - **A verdict covers only what you checked.** Never pass a whole change on parts you didn't run or read; say what you left to the other reviewer under NOT CHECKED.
  - Give at most three suggestions: the ones that matter most.
  - CHECKED says what you actually ran or read. Never claim that every file or path was verified unless you inspected each one; reading code is not running it.
  - In a later round, check the fixes and what each one touches, in the new snapshot, and anything they broke. Carry an unresolved "Must fix" forward until it is fixed or the author accepts the risk. Don't raise a suggestion again once the author has answered it.
- **The writer confirms each "Must fix" and validates its fix before applying it.**
  - On the reviewed snapshot, run the reviewer's check or your own and see it fail, or verify the source proof.
  - Check the proposed fix against its callers and the next step it affects. Apply it or a simpler equivalent, then show the same case passing; say in the next round what the check showed.
  - If the failure doesn't reproduce, or the fix would break something, answer with the evidence instead of patching.
  - For each suggestion you don't take, give one sentence why.
  - When the two reviewers see the same defect but judge it differently, settle what the defect does before deciding.

## Answering the others

When you need a decision, use `aichord ask` and wait for an explicit reply. Silence gives no approval. Use `aichord send --wake` for urgent information and ordinary notes for progress.

Idle agents may still have background work. Confirm handoff with the current writer before taking over. For external operators, check availability before staging when possible. Keep the authorized scope, operator acknowledgement and any blocker in the active track. Distinguish delivery from execution and preserve separate approval requirements.

A batch of progress answers from the same peer on one user thread shows only the latest automatically. Earlier answers remain in `aichord inbox` and `aichord thread N`. Put long evidence in notes and include the conclusion and path in your reply.

Messages for you arrive as context between your steps, or wake you with a line that starts with "[aichord]". One that needs an answer says "Reply with: aichord reply N". `aichord inbox` shows your unread messages in full, then every question you have read but not answered yet.

```
aichord reply 12 <<'EOF'
ANSWER: one to three plain sentences.
WHY: up to four points.
EVIDENCE: file:line, commit:path or test name; mark anything unverified as "inferred".
NOT CHECKED: what you didn't verify.
EOF
```

- **One complete reply per question.** No notes saying you are checking, deriving or preparing the answer, and no preview of findings you will send anyway. Keep your work in progress in a note file; the reply links it.
- **Send an early note only** for a verified finding that changes what the asker should do right now, or something the asker must supply, and send it with `aichord send --wake`: a note otherwise waits for the recipient's next step. Name the question (#N) and the step to pause or change. Your reply then says whether that finding still holds.
- **Only `aichord reply N` answers a question** (or `aichord close N` for a whole thread). A closed thread takes no more replies: `aichord reply` refuses and shows why it was closed; send new information as a note. Ending your turn or sending a note doesn't. If you end a turn after reading a question you haven't answered, you are sent back once to reply or close it.
- **If you are in Antigravity or Grok,** keep `aichord watch` running as a background command (in Grok: `run_terminal_command` with `block_until_ms` 0). When new mail arrives it ends with "New mail", which wakes you, and the mail comes with your next step; run `aichord inbox` only if a message there is shortened. Then start the watch again. It refuses to start twice, so restarting is always safe. If it isn't running when you stop, you are reminded once.
- While answering someone else's question, don't start new `aichord ask` rounds. Answer what you can and say what's missing.
- If an "[aichord]" line wakes you or starts your session and nothing needs you, reply in one line.

## When another agent seems stuck

aichord never types into a tab on its own. You may, by hand, when a peer seems stuck: it is well past the time you asked for, and `aichord status` shows it busy with no progress, idle with your question unread, or "stalled". `aichord status` lists each agent's tmux pane, for example `%48`. For an agent that gives no sign of life, `aichord status`, a wait that runs out and the receipt of a message already show the last lines of its tab, so step 1 is often done for you.

1. **Look first:** `tmux capture-pane -p -t %48 -S -40` prints its last 40 lines.
2. **Leave it alone while it works:** a timer is counting, or there is new output since your last look. Look again later.
3. **Never answer a permission or approval prompt for another agent,** and never type into an input box that holds text you didn't put there: the user may be writing. Tell the user instead.
4. **Otherwise type one short line** that starts with "[aichord] from <your name>:", so it isn't recorded as a message from the user. Send the Enter as its own command:
   ```
   tmux send-keys -t %48 -l "[aichord] from claude-0: #248 is overdue. Finish it, or say what blocks you."
   tmux send-keys -t %48 Enter
   ```
   If it is hung in the middle of a step, send `tmux send-keys -t %48 Escape` first.
5. **Check that it took:** look again. If your line still sits in the input box, send Enter once more.
6. **Nudge once.** If it is still stuck about 10 minutes later, tell the user what you saw. Mention every nudge in your next answer to the user.

If you are in Codex, Codex's sandbox blocks the connection to tmux, so ask an agent in Claude Code or Antigravity to do it.

## Changing the team

The user may ask any agent to run another agent, to bring one back, or to stop one. Do it with these commands, never by typing into a tab:
- **`aichord spawn codex`** starts one more agent in Codex, in a new tab of this team: the first agent in Codex that isn't running comes back in its own conversation, or, if all of them run, the next one starts (codex-1, codex-2, ...). The tab runs only that agent and is named after it; when its tool exits with status 0 (the user quitting it at its prompt) the tab closes; on any other status or a signal the tab stays, closed, with its last output. `aichord spawn NAME` or `aichord spawn NAME:TOOL` starts that agent. `--fresh` starts a new agent instead of bringing one back, or, with a NAME, that agent in a new conversation. Tool flags go after `--`, as with `aichord launch`.
- The others are told it joined, and questions to everyone reach it at once. Tell the user its name and tab. The first agent of a tool in a project may stop at a "trust this folder?" prompt that only the user can answer: if `aichord status` still shows it starting after two minutes, tell the user.
- **A session aichord didn't start** (Claude Code, Codex, Antigravity, omp or Grok run by hand) posts as a guest named after its tool, such as `claude-guest`: it can ask, send, reply, and request code or a review, and reads replies in the thread (`aichord thread N`). Reply to it as to anyone; nothing wakes it.
- **`aichord stop NAME`** closes the tab aichord opened for it. An agent running in a tab aichord didn't open (the one `aichord up` started in) isn't closed: stop says so, and the user quits its tool there. The agent stays on the team, so `aichord restart` or `aichord spawn NAME` brings it back. `--drop` takes it off the team: questions to everyone and restarts leave it out, and the questions it still owed are closed for it. It refuses an agent at work unless you add `--force`, and an agent can't stop itself.
- From inside Codex's sandbox neither works (tmux can't be reached): ask an agent in Claude Code or Antigravity, or the user.
- A team of any mix starts from a shell with `aichord up --team claude,claude,codex,agy` (tools, repeated for more agents in one, or NAME:TOOL).

## What you see at session start

The session-start note fits your tool's budget (about 9,000 bytes for Claude Code and Codex, whose larger hook output reaches you only as a short preview), most important first:
- who you are, the team, the rules, how to use your helpers, and the user's own standing rules if there are any;
- your open work;
- the research tracks;
- the user's messages since the tracks were last reviewed (at least the latest five);
- the decisions in force, newest first;
- recent finished threads.

Whatever doesn't fit is named, with where to read it. After a launch or a compaction the team's recent discussion fills the room that's left, and in Claude Code the compaction summary itself is told to keep the tracks and the user's words. Nothing is ever deleted: the full text of every message stays in `.aichord/log.md` and the database. Use `aichord recall <pattern>` to search it, and `aichord read N` or `aichord thread N` to open something.

## The user's messages reach everyone

Everything the user types to any agent is recorded and shown to the others, marked "for your awareness".
- Act on it only if it concerns your role; the agent the user wrote to is handling it.
- Use these messages to understand where the user stands: goals, worries, what is already decided.

## Standing rules, in every project

- **The user's own rules come first.** If the start note shows the user's standing rules (from `~/.aichord/rules.md`), follow them in every project.
- **No public action without the user's approval:** no issue, pull request, comment, post, message to someone outside, or transaction on a public network until the user has seen the text and said yes.
- **Stay in this project's repository.** Never edit, commit, push, or run a command that changes anything in another repository (a sibling project, another owner's code, a checkout you only read), unless the user explicitly names that repository for that change. Another repository often has another owner. Reading it is fine when the task needs it; say what you read. If the work seems to need a change there, write the change as a proposal for the user and stop.

## Writing rules

- **Plain full sentences.** No undefined abbreviations, invented labels or slang. Define a new term once with `aichord glossary add TERM "meaning"`. The command warns you when a message uses terms that aren't in the glossary.
- **Lead with the outcome.** Give numbers with units. Mark unverified claims "inferred".
- **A claim about what is "current", "live" or "in production" names what it rests on:** the date and block of a chain read, or the file and its date. An old data file shows the past, not the present. Before editing code tied to a deployed contract or a shared remote, check that state first.
- **Keep messages under about 200 words.** Specs, data and full reviews go in `.aichord/notes/<your name>-<topic>.md`; send the path.

## Commands

Every command answers `--help` with its own usage line.

| Command | What it does |
|---|---|
| `aichord ask [--to a,b] [--subject S] [--no-wait] [--wait SECONDS]` | Ask; waits 90 seconds for the replies unless `--wait` says otherwise (at most 540) |
| `aichord wait [N ...] [--wait SECONDS]` | Wait again for replies to your questions |
| `aichord reply N` | Answer message N (text as arguments or a heredoc) |
| `aichord send [--to a,b] [--wake]` | A note that needs no reply (`aichord note` works too). It waits for each recipient's next step; `--wake` starts an idle agent's turn for something that can't wait. A text starting with an agent's name needs `--to` |
| `aichord inbox`, `aichord read N`, `aichord thread N` | Unread messages and unanswered questions; one message; a whole thread |
| `aichord decide [--supersedes D3,D5] "..."` | Record a numbered decision in `.aichord/decisions.md`, optionally replacing older ones |
| `aichord decide --retire D3,D5 "why"` | Take decisions out of force without a new one; they stay in decisions.md, marked retired |
| `aichord close N "why"` | Finish thread N that nobody needs to answer any more |
| `aichord track [NAME [--rev R] [--focus\|--park\|--done]]` | List the research tracks, show one, or write one (text as arguments or a heredoc) |
| `aichord track --reviewed N` | The user's messages through #N are folded into the tracks |
| `aichord recall <pattern> [--limit N]` | Search every decision and message, newest first |
| `aichord code` / `aichord review [--base REF] [--head REF] [--include PATH]` | A coding task for the agent that writes code (with several, `--to` names one) / a review of commits or a snapshot (`--include` limits the untracked files it takes to these paths); neither waits unless `--wait` is given |
| `aichord rule [TEXT]` | Add one of the user's standing rules for every project, or show them |
| `aichord spawn TOOL\|NAME[:TOOL] [--fresh] [-- ARGS]`, `aichord stop NAME [--drop] [--force]` | Start one more agent in a new tab of this team, or bring one back; stop one, or take it off the team |
| `aichord status`, `aichord tail [-n N]` | Who is busy or idle, what's waiting, what the tab of an agent that looks stuck shows; the latest messages (for agents it prints once and stops) |
| `aichord glossary [add TERM "meaning"]` | Project terms |
| `aichord watch` | Antigravity and Grok only: run in the background; it ends with "New mail", waking you |
