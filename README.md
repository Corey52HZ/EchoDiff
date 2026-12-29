# EchoDiff 回声尺

一款在本机运行的 Claude Code 与 Codex 终端输出对比工具。它帮助你判断一次改变之后，同一条命令是返回了更多文字、运行得更频繁，还是两次做的工作不同。用固定答案的纯文本样本，可以检查输出缩短时丢了哪些已知行。

**立即运行**　在 GitHub 仓库首页选择 **Code → Download ZIP**，解压后用 Chrome 打开 [EchoDiff.html](EchoDiff.html)。自带 4 个合成示例，可切换中英文。网页无安装步骤，无账号，无 API 密钥和服务器要求。浏览器版与命令行版使用相同的解析和对比代码。

- [打开中文产品机会研究](Research.html) · [四个平台的 70 条证据](Evidence.csv)
- [验证记录与技术边界](docs/VALIDATION.md) · [首批付费试验](docs/PILOT.md) · [32 个竞品仓库](docs/Competition.csv)
- [主要对照样本](samples/ClaudeCode/) · [固定答案文本](samples/echodiff-check.txt)

## 三分钟试用

1. **找出变化。** 用默认「输出增长」示例。每会话字符量增加 160.9%。点「测试」柱，再点命令编号看单次均值、P90、错误标记和两侧最长输出所在位置。命令只在你点击「本机查看原命令」后显示。
2. **换一个分母。** 选「合并步骤」，按会话总量相同。切到「按模型回复」，每条活跃回复读到的文字增加 200%。同一批工作可以因调用合并而改变每一步的数值。
3. **找一次误判。** 选「输出截断」。总体文字少了约 71%，但每次完整文件读取只保留 32/384 行。点「查看缺行位置」确认第 17 至 368 行始终缺失，再点「对比复测组」查看恢复情况。再点「查看复测方案」切换为基准与复测对比。
4. **补充验收结果。** 在「查看复测方案 → 记录任务通过数」输入 `6/6` 和 `3/6`。此时会优先显示任务通过率下降。这是手工记录，和终端退出码分开。切换数据分组、数据筛选或重导时清空。
5. **生成可复核材料。** 从「导出报告」预览完整报告或工单摘要。复制与 Markdown 对应当前预览，JSON 是全量结构化对比，CSV 是逐命令数据。合成样本均有显式标记。产品不会发送工单。

## 导入自己的日志

1. 点击「导入日志」，选相关的原始 `.jsonl` 或 `.ndjson` 文件。也可拖放多份文件。目录按钮依赖浏览器支持。macOS 文件选择器中按 Shift + Command + G 可输入路径。Windows 资源管理器可用用户目录路径。

   | 客户端 | macOS / Linux 常见位置 | Windows 常见位置 |
   | --- | --- | --- |
   | Claude Code | `~/.claude/projects/` | `%USERPROFILE%\.claude\projects\` |
   | Codex | `~/.codex/sessions/` | `%USERPROFILE%\.codex\sessions\` |

   自定义数据目录、远端容器和 WSL 的记录可能位于其他位置。只选有权分析的文件。没有完整终端调用与结果的纯聊天、MCP 或 Read 记录可能不会产生任何可用结果。

2. 自动分组默认取按数值排序最高的两个已识别版本，也能选择版本或改为按 UTC 时间点切分。恰好位于分界点的调用进入右侧。只有一个版本时默认按可区分的时间点切分。若两者都不能分开，先显示一侧总量。自动选出的两个版本并不必然是最近使用的两次配置。
3. 手动分组更适合重复任务。将原始基准、发生变化、再次调整的日志分别放在 A、B、C 文件组。界面左右位置始终叫 A、B，组名显示在字母旁。比较 B 文件组与 C 文件组时，左侧是对照、右侧是复测。JSON 的 `groups` 和 CSV 的 `source_a/source_b` 记录来源。不要重复选择同一份文件充当两侧。
4. 先限定同一客户端、模型、运行端、目录和代理角色。默认主会话，只有子代理记录时网页会优先展示子代理。点击「扫描明细」看调用覆盖率、字符覆盖率、未匹配原因、缺失字段和跳过行数。若原来不同目录的工作恰好有同一条命令，也不会把它们强行配对。
5. 选择一个有明显变化的类别，检查详情及建议。每次只更改一处，复测同一任务。若文件跨越原来的两侧，添加 C 时可能需要手动重选独立文件。网页不会编辑任何配置、执行导入的命令或上传日志。

### 没有足够的相同命令时

点「固定样本」下载 `echodiff-check.txt`，也可从 `samples/` 复制。将这个 36 KiB 文本放在一个空测试目录，保留原名。在两套设置里使用同一路径、同一模型与终端，分别让编程助手按页面提示逐条运行。建议每组 3 个独立会话。这样做可能使用助手额度。EchoDiff 自己不会执行这些命令。

| 固定检查 | macOS / Linux | 预期保留 |
| --- | --- | ---: |
| 文件头 | `head -n 16 echodiff-check.txt` | 16 行 |
| 筛选 | `grep ' KEEP ' echodiff-check.txt` | 96 行 |
| 整个文件 | `cat echodiff-check.txt` | 384 行 |

网页也给出 PowerShell 对应命令。识别要求命令按原文出现。助手添加前缀、组合多条、改写路径或异步返回时，需要核对实际记录。匹配的是已知样本的完整行内容与编号，不检查顺序，也不能保证其他任务的语义正确。用量和时间影响很大的工作，仍要作实际验收。

## 命令行与本地构建

需要 Node.js 18 或更高版本。无需 `npm install`。在解压后的 EchoDiff 目录执行。

```sh
node cli.cjs --help
node cli.cjs --demo rise
node cli.cjs --demo batch --basis step --lang en
node cli.cjs --demo probe --format issue
node cli.cjs --demo rise --outcomes 6/6,3/6 --format json

node cli.cjs --before samples/ClaudeCode/A-before --after samples/ClaudeCode/B-after --format md
node cli.cjs --before samples/ClaudeCode/B-after --after samples/ClaudeCode/C-retest --format json
node cli.cjs --auto samples/Codex --left 0.1.0 --right 0.2.0 --format csv
node cli.cjs --auto samples/Codex --at 2026-12-09T00:00:00Z --lang en
```

`--before`、`--after` 和 `--auto` 均可重复传入。使用指定路径下的 JSONL 或 NDJSON，跳过符号链接。混合客户端需要显式选择 `--provider cc` 或 `--provider cx`。筛选可用 `--model`、`--surface`、`--role main|sub|all`、`--basis session|step`。报告写到标准输出，重定向前请确认目标路径不覆盖需要的文件。

`--outcomes A通过/A尝试,B通过/B尝试` 记录同一套任务的手填验收。`--format md|issue|json|csv` 中，前三者保留验收信息。`--probe` 仅输出固定样本纯文本。

### 可选的命令行阈值检查

```sh
node cli.cjs --before samples/ClaudeCode/A-before --after samples/ClaudeCode/B-after --fail-above 25 --format json
```

上例故意返回 3。阈值是所选单位的**整体字符量增长百分比**，默认单位是活跃会话，传入 `25` 表示大于 25% 时拦截。未传阈值只出报告，不因数值涨跌改变退出状态。

| 退出码 | 含义 |
| --- | --- |
| 0 | 已输出双侧报告。启用门槛时，未触发当前门槛。 |
| 2 | 参数或读取失败、缺少一侧，或在启用阈值时样本不够可比。缺少关键字段、重复跨组、角色混合、上限变化、截断提示、部分验收失败等也可能出现此码。 |
| 3 | 启用门槛且增长超限，复测侧固定样本不完整，或手填的 B 通过率下降、B 无任务通过。 |

门槛不替代你的测试套件。手填通过数的任务总量和日志会话数是独立口径。即使全部通过也不能证明节省了订阅费。

### 重新构建与测试

```sh
node make-samples.cjs
node build.cjs
node --test tests/engine.test.cjs tests/cli.test.cjs
node tests/check-evidence.cjs
```

第一条只在你希望重新生成自带的合成夹具时使用，会重写 `samples` 下保留的固定文件名。第二条由 `src` 重建单文件网页。测试使用 Node 内置测试器，POSIX 上还会针对内置样本调用固定的 head、grep、cat，不执行会话文件里的任何命令。最后一条会离线核验打包的研究样本统计。

## 隐私与技术限制

- 网页只读你明确选取的文件，文件引用和分析状态保留于本次打开的页面。清空或刷新可释放它们。无远程字体、分析脚本、第三方运行库或网络接口。浏览器下载、剪贴板、系统历史和安装的扩展仍受本机环境管理。
- 导出不含命令原文、原始返回、提示词、路径、原始会话标识或绝对时间。有限的版本、模型名、统计量和手填验收可能仍可辨识你的环境。对外分享前请复查。工单摘要同样只生成文本。
- 只计配对的终端文本。字符数不是 token、账单、上下文总量、缓存价格或可用额度。应用不判断服务商是否改变规则。
- 同一命令在不同提交中会产生不同结果。三项拆分是算术关系。所选样本不能保证因果关系。更多范围说明和可复验结果见 [验证记录](docs/VALIDATION.md)。

## English quick start

Open `EchoDiff.html` in a modern browser and select **EN**. Try the synthetic truncation scenario, then import your own local JSONL files. Use one provider and stable project, model, and client settings. Compare output per active session and inspect exact coverage before interpreting a change. Verify task acceptance separately, and review all exports before sharing. The app has no server, API key, or runtime dependency. Node.js is only needed for the optional CLI and rebuild.
