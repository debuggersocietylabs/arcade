# 2026-12-02 · Wanted regression timing on software-rendered CI

**Type:** infra · **Games touched:** harbor-city

The first branch CI passed all checks. The duplicate pull-request CI ran browser tests concurrently and advanced only 4.48/4.74 simulation seconds during the wanted regression's 60-second peaceful-wait budget. Both attempts failed before the crime was injected.

Increase that wall-clock budget to 120 seconds and the total test allowance to 240 seconds. Keep the five-second peaceful simulation wait, three-second pursuit wait, single heat injection, dispatch assertion, wanted threshold, and no-arrest/no-death checks unchanged. No game behavior changed. The focused production-build regression passes again locally in about 1.5 minutes. The complete local suite already passed 265 unit tests and 36 browser scenarios without retries.
