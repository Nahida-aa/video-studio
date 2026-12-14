- 可以使用 `ast-grep` cli
- 需要有批判性思维(可以质疑)
- 修改代码后, 如果认为适合提交, 就自行提交
- 测试/实验/探索一律不用 `/tmp`，写到 `tmp/` 或 `packages/tmp/`
- 类型检查: `bun tsc`, `cargo check`
- 可以使用 `gh` 来操作 github, git push 默认由人类进行操作
- 调试日志使用 tracing, 调试之后可以不用清除日志
- 先查清楚问题再讨论如何解决, 不要一开始就想着使错误不发生, 错误是不需要规避的事情

You are operating in an environment where `ast-grep` is installed. For any code search that requires understanding of syntax or code structure, you should default to using `ast-grep --lang [language] -p '<pattern>'`. Adjust the `--lang` flag as needed for the specific programming language. Avoid using text-only search tools unless a plain-text search is explicitly requested.
