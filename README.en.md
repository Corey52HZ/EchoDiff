# EchoDiff

**English** · [简体中文](README.md) · [Download ZIP](https://github.com/Corey52HZ/EchoDiff/archive/refs/heads/main.zip) · [MIT License](LICENSE)

EchoDiff compares shell output in two sets of **Claude Code** or **Codex** session logs. It shows which commands returned more text, which ran more often, and how much of the change came from commands that appeared on only one side.

If you added an output filter, you can also check which lines disappeared from a known test file and record whether the same tasks still pass.

## Try it in a minute

1. [Download the project](https://github.com/Corey52HZ/EchoDiff/archive/refs/heads/main.zip) and extract the ZIP.
2. Open `EchoDiff.html` in Chrome and select **EN** in the top bar. The page runs offline without an account, an API key, a server or a package install.
3. In **Demo · Growth**, select **Tests** and open command **C01**. It ran 12 times in A and 18 times in B. Its average output also grew from 2,142 to 7,943 characters per call.

![Growth demo showing the change in characters per session and how much came from output size, frequency and unmatched commands](docs/demo-en.png)

The four demos use synthetic data. The version numbers and results describe the examples only.

| Demo | What to try | What to look for |
| --- | --- | --- |
| Growth | Open **Scan details** | Output per active session grew 160.9%. Five shared commands cover 48 of 54 calls on each side. |
| Batching | Switch from **Session** to **Reply** | The session total stays flat. Each active reply receives 200% more text because it groups more calls. |
| Sparse | Check the match coverage | Only 11.1% of calls match on either side. The tasks may have changed. |
| Truncation | Select **Missing rows**, then close the dialog and choose **Use retest** | Output shrank 70.9%. Each full read in B lost rows 17–368. The retest restores all 384 rows. |

## Compare your own sessions

Choose **Import logs** and select the relevant `.jsonl` or `.ndjson` files. Start with a short time range in one project. Custom data directories, WSL and remote environments may store logs elsewhere.

| Client | macOS / Linux | Windows |
| --- | --- | --- |
| Claude Code | `~/.claude/projects/` | `%USERPROFILE%\.claude\projects\` |
| Codex | `~/.codex/sessions/` | `%USERPROFILE%\.codex\sessions\` |

1. **Choose the comparison.** For a repeatable test, select **Manual groups**. Put the baseline in A, the changed setup in B and an optional retest in C. Use separate files for each group. Automatic grouping picks the two highest recorded versions. You can also split at a UTC timestamp. Calls at the cutoff go to the right side.
2. **Keep the workload comparable.** Use **Filter** to narrow the model, directory, client and agent role. Keep the task and repository revision fixed when possible. Compare Claude Code and Codex separately.
3. **Check coverage.** Open **Scan details** to see how many calls and characters matched. An exact match requires the same provider, project directory, model, role, tool, literal command and explicit working directory. A common command can still behave differently after a code change.
4. **Inspect the change.** Select a command family and open a command ID to see the mean, P90 and the location of the longest result on each side. **Reveal locally** shows the command text on your screen.
5. **Retest one change.** Choose **Retest plan → Record task results**. For example, enter `6/6` and `3/6` if all six tasks passed in A and only three passed in B. These are manual counts, independent of shell exit codes. Changing groups or filters can clear them.

### Check for missing lines

When your sessions have little overlap, choose **Control test** or copy [echodiff-check.txt](samples/echodiff-check.txt) into an empty test directory. Keep the filename, directory, shell and model the same in both runs. Ask your coding assistant to run each command separately and verbatim. The app also lists PowerShell equivalents.

| Command on macOS or Linux | Expected intact rows |
| --- | ---: |
| `head -n 16 echodiff-check.txt` | 16 |
| `grep ' KEEP ' echodiff-check.txt` | 96 |
| `cat echodiff-check.txt` | 384 |

Import both sets of sessions. EchoDiff checks known row contents and numbers, including missing or duplicate rows. It ignores row order. A rewritten command may go unrecognized. Running the test through your assistant may consume its quota.

## Optional command line

Use Node.js 18 or later in the extracted project directory. There are no packages to install. Add `--lang en` for English Markdown and issue summaries.

```sh
node cli.cjs --help
node cli.cjs --demo rise --lang en
node cli.cjs --demo probe --format issue --lang en
node cli.cjs --before samples/ClaudeCode/A-before --after samples/ClaudeCode/B-after --lang en
node cli.cjs --auto samples/Codex --left 0.1.0 --right 0.2.0 --format csv
node cli.cjs --auto samples/Codex --at 2026-12-09T00:00:00Z --lang en
```

Replace the sample paths with your own files or directories. Repeat `--before`, `--after` or `--auto` for multiple paths. The CLI skips symbolic links. Use `--provider cc` for Claude Code or `--provider cx` for Codex when a folder contains both.

| Option | What it controls |
| --- | --- |
| `--basis session` or `--basis step` | The default is per active session. A step is a Claude Code reply or a Codex turn with shell results. |
| `--model`, `--surface`, `--role` | Filter the model, client or role. Roles are `main`, `sub` and `all`. |
| `--outcomes 6/6,3/6` | Record passed/attempted tasks for A and B. |
| `--format md`, `issue`, `json` or `csv` | Print a full report, issue draft, structured report or per-command table to standard output. |

### Optional regression check

The following synthetic example exits with code **3** because growth per active session exceeds 25%.

```sh
node cli.cjs --demo rise --fail-above 25 --format json
```

| Exit code | Meaning |
| --- | --- |
| `0` | Both sides produced a report. Any enabled check passed. |
| `2` | Invalid input, missing data on one side, or insufficient evidence for an enabled check. |
| `3` | With the check enabled, growth exceeded the threshold, the B control failed, or B had a lower pass rate or zero accepted tasks. |

## Privacy and interpretation

- EchoDiff reads selected logs locally. It never runs commands from them or uploads the files. Close or reload the page to clear the current analysis.
- **Export** produces Markdown, an issue draft, JSON or CSV. Reports omit raw commands, output, prompts, file paths, original session IDs and absolute timestamps. Review model names, versions, counts and task results before sharing. Never attach private transcripts to a public issue.
- Counts measure Unicode characters in paired shell results, including whitespace. They cannot establish token usage, costs, subscription limits or causation. Chat-only logs and unsupported tools may produce no results.
- A unit is active when it has at least one paired result. A session that crosses a time boundary can contribute to both groups. The size, frequency and unmatched contributions add up to the total change.

## Build and test

```sh
node build.cjs
node --test tests/engine.test.cjs tests/cli.test.cjs
node tests/check-evidence.cjs
```

The build regenerates `EchoDiff.html` from [src](src/). The last command checks the research totals offline. Run `node make-samples.cjs` only to regenerate the bundled synthetic fixtures. It overwrites the reserved sample files.

The [technical report](Research.html), [63 public records](Evidence.csv) and [validation notes](docs/VALIDATION.md) are in Chinese. Open the downloaded HTML report locally to explore its interactive charts and filters.

## License

EchoDiff is available under the [MIT License](LICENSE). Copyright © 2026 Corey52HZ. The standalone `EchoDiff.html` file includes the full license text. Third-party materials referenced in the research retain their original terms.
