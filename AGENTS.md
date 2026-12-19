## Work Efficiently

Every turn re-sends the whole conversation, so batch independent work:
- Issue all independent searches, file reads, and file edits or writes in parallel within the same turn. Avoid single-call turns when multiple independent actions are known.
- Read whole files when within the tool's limit; otherwise read substantial ranges plus the top of the file (imports/headers) if you may edit it.
- Prefer built-in file and search tools over shell commands for reading and searching.
- When running shell commands, prefer simple single commands over long `&&`/`;` chains for routine checks, and fix all reported errors before re-running after a failure.
- Never repeat a search or re-read unchanged content already in context.
- Never skip verification or tests to save turns, and don't re-run passing tests or diffs without new edits.
