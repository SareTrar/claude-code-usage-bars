# usage-bars

A Claude Code mod that shows three thin bars floating just above the message box:

- **Usage**: how much of your 5-hour usage limit you've used, and when it resets
- **Context**: how full the current context window is (tokens used / window size)
- **Weekly**: how much of your weekly usage limit you've used, and when it resets

Each bar is Claude's clay orange below 40%, yellow from 40% to 70%, and red above 70%. The bars update after every reply.

> **Disclaimer:** this mod was made 100% with Claude Code (Opus 5.5). Every line of code, and this README, was written by Claude.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install usage-bars --marketplace SareTrar/claude-code-usage-bars
```

Answer `y` to add the marketplace, then pick a scope (user scope loads it in every session).

From a shell:

```
claude plugin install usage-bars --marketplace SareTrar/claude-code-usage-bars
```

In the Claude desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `SareTrar/claude-code-usage-bars`, then **Add plugin**.

## Use

- The bars appear on their own once the mod is installed.
- `/usage-bars` hides or shows them.
- The usage and weekly bars fill after the first reply, and only on a Claude subscription plan (they read the rate-limit windows Claude reports). Until then they say "no reading yet".

## License

MIT
