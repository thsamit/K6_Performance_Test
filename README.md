# K6_Performance_Test – Performance Testing with k6

A beginner-friendly performance testing project built with [k6](https://k6.io/). It contains three small test scripts that demonstrate core k6 concepts: virtual users (VUs), load stages, checks, thresholds, groups, weighted traffic distribution, environment variables and HTML reporting.

By default the tests target [`test.k6.io`](https://test.k6.io), a public site provided by the k6 team for practice.

---

## Table of Contents

- [About k6](#about-k6)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Test Scripts](#test-scripts)
- [Key Concepts Demonstrated](#key-concepts-demonstrated)
- [Running the Tests](#running-the-tests)
- [Understanding the Results](#understanding-the-results)
- [HTML Reports](#html-reports)
- [Troubleshooting](#troubleshooting)
- [Responsible Testing](#responsible-testing)
- [Useful Resources](#useful-resources)

---

## About k6

[k6](https://k6.io/) is an open-source load and performance testing tool from Grafana Labs. Key characteristics:

- **Tests are written in JavaScript (ES6 modules)**, so they are easy to read, review and version-control.
- **The engine is written in Go**, which makes it fast and light on resources. A single machine can simulate a large number of users.
- **Pass/fail criteria are built in** through *thresholds*, so tests can be used in CI/CD pipelines.
- **Rich metrics out of the box**, such as request duration, failure rate, throughput and more.

> Note: k6 is **not** a Node.js runtime. You cannot use arbitrary npm packages or Node APIs in scripts. You use k6's own modules (`k6/http`, `k6`, etc.).

---

## Prerequisites

| Requirement | Notes |
|---|---|
| k6 | Installed as described below |
| Git | To clone the repository |
| Internet access | Needed to reach `test.k6.io` and to download the HTML reporter library at runtime |

---

## Installation

### Windows (Chocolatey)

Open **PowerShell or Command Prompt as Administrator** and run:

```powershell
choco install k6
```

Verify the installation:

```powershell
k6 version
```

You should see output similar to `k6 v0.xx.x (...)`.

To upgrade later:

```powershell
choco upgrade k6
```

---

## Getting Started

1. **Clone the repository**

   ```bash
   git clone https://github.com/<your-username>/K6_Performance_Test.git
   cd K6_Performance_Test
   ```

2. **Run your first test**

   ```bash
   k6 run scripts/first_k6_script.js
   ```

3. **Run a test against a different environment** (optional)

   ```bash
   k6 run -e BASE_URL=https://your-target-site.com scripts/first_k6_script.js
   ```

> Always run commands from the **project root** (`K6_Performance_Test/`) so that relative paths such as `reports/` resolve correctly.

---

## Project Structure

```
K6_Performance_Test/
├── reports/                  # Generated HTML reports (git-ignored)
│   └── .gitkeep              # Keeps the empty folder in Git
├── scripts/                  # k6 test scripts
│   ├── first_k6_script.js    # Basic smoke/load test of the home page
│   ├── traffic_split.js      # Weighted traffic distribution (60/20/20)
│   └── user_groups.js        # Sequential user journey using groups
├── .gitignore                # Ignores generated reports/*.html
└── README.md
```

| Path | Purpose |
|---|---|
| `scripts/` | All test scripts. Each file is independently runnable. |
| `reports/` | Output folder for HTML reports produced by `handleSummary`. Contents are ignored by Git. |
| `.gitignore` | Prevents generated report files from being committed. |

---

## Test Scripts

| Script | What it does | Concepts covered |
|---|---|---|
| `first_k6_script.js` | Sends a `GET` request to the home page and verifies a `200` status. | Stages, VUs, `check`, `threshold`, `sleep`, env variable |
| `user_groups.js` | Each virtual user visits Home → News → Blog in sequence, with think time between pages. | `group`, sequential user journey, `handleSummary` |
| `traffic_split.js` | Each iteration randomly chooses one page to visit: Home 60%, News 20%, Blog 20%. | Weighted traffic distribution, `group`, `handleSummary` |

**Pages exercised** (relative to `BASE_URL`):

| Page | Path |
|---|---|
| Home | `/` |
| News | `/news.php` |
| Blog | `/blog` |

---

## Key Concepts Demonstrated

### Virtual Users (VUs)

A VU is a simulated user running your script in a loop. In k6, the `default` function is executed repeatedly by every active VU for the duration of the test.

### Load Profile: Stages

Instead of a fixed number of VUs, scripts use `stages` to model realistic load that ramps up, holds and ramps down:

```js
export const options = {
  stages: [
    { duration: "5s", target: 10 }, // ramp up from 0 to 10 VUs over 5 seconds
    { duration: "3s", target: 10 }, // hold at 10 VUs for 3 seconds
    { duration: "5s", target: 0 },  // ramp down to 0 VUs over 5 seconds
  ],
};
```

Total test time: **13 seconds**. These values are intentionally short for learning. Increase them for real load tests.

### Fixed VUs and Duration (alternative)

For a simple constant load you can use `vus` and `duration` instead of `stages` (shown commented out in `first_k6_script.js`):

```js
export const options = {
  vus: 3,
  duration: "5s",
};
```

> `stages` and `vus`/`duration` are alternatives. Use one or the other.

### Checks

Checks are assertions on responses. A failed check **does not stop the test**; it is recorded in the `checks` metric.

```js
check(response, {
  "status is 200": (r) => r.status === 200,
});
```

### Thresholds

Thresholds are the pass/fail criteria of the whole test. If any threshold is breached, k6 exits with a non-zero code, which is what makes it usable in CI.

```js
thresholds: {
  http_req_duration: ["p(95)<500"], // 95% of requests must finish under 500 ms
},
```

### Groups

`group()` organizes related requests under a readable name, so the report shows metrics per logical step (e.g. "Open Home Page").

```js
group("Open Home Page", () => {
  http.get(BASE_URL);
});
```

### Sleep (think time)

`sleep(n)` pauses a VU for `n` seconds to mimic real user think time. Without it, each VU would send requests as fast as possible.

### Traffic Split

`traffic_split.js` distributes load across pages by probability:

```js
const TRAFFIC_SPLIT = {
  home: 0.6, // 60%
  news: 0.2, // 20%
  blog: 0.2, // 20%
};
```

On each iteration `Math.random()` selects a page. The split is statistically approximate: the shorter the test, the more the actual percentages may drift from 60/20/20.

### Environment Variables

The target URL can be overridden at runtime without editing code:

```js
const BASE_URL = __ENV.BASE_URL || "https://test.k6.io";
```

```bash
k6 run -e BASE_URL=https://staging.example.com scripts/user_groups.js
```

### HTML Reports (`handleSummary`)

`handleSummary` runs once at the end of the test and lets you write custom output files. This project uses the community [k6-reporter](https://github.com/benc-uk/k6-reporter) to generate an HTML report.

---

## Running the Tests

Run from the project root:

```bash
# 1. Basic test
k6 run scripts/first_k6_script.js

# 2. User journey with groups
k6 run scripts/user_groups.js

# 3. Weighted traffic split
k6 run scripts/traffic_split.js
```

Useful CLI options:

| Option | Example | Description |
|---|---|---|
| `-e` | `-e BASE_URL=https://example.com` | Pass an environment variable |
| `--vus` / `--duration` | `k6 run --vus 5 --duration 10s scripts/first_k6_script.js` | Override VUs and duration (this replaces `stages`) |
| `--quiet` | `k6 run --quiet scripts/user_groups.js` | Reduce console output |

---

## Understanding the Results

After each run k6 prints a summary. The most important lines:

| Metric | Meaning |
|---|---|
| `checks` | Percentage of checks that passed |
| `http_req_duration` | Total request time. Look at `avg`, `p(90)`, `p(95)`, `max` |
| `http_req_failed` | Percentage of failed requests (network errors or non-2xx/3xx responses) |
| `http_reqs` | Total requests and requests per second (throughput) |
| `iterations` | How many times the `default` function completed |
| `vus` / `vus_max` | Active and peak virtual users |

A ✓ next to a threshold means it passed; a ✗ means it was breached and k6 will exit with a failure code.

---

## HTML Reports

Scripts that define `handleSummary` write an HTML report to the `reports/` folder after the run:

| Script | Report file |
|---|---|
| `user_groups.js` | `reports/HTMLReport1.html` |
| `traffic_split.js` | `reports/HTMLReport2.html` |

Open the file in any browser to view the charts and tables.

> Reports are **git-ignored** (`reports/*.html`). They are generated locally and are not committed. Each run overwrites the previous report of the same name.

---

## Troubleshooting

| Problem | Likely cause / fix |
|---|---|
| `k6 is not recognized as a command` | Close and reopen the terminal after installing. Confirm with `choco list k6` or `k6 version`. |
| `choco` is not recognized | Install Chocolatey first: <https://chocolatey.org/install> |
| Import error for `k6-reporter` | The script downloads the reporter at runtime. Check your internet or proxy settings. |
| No report file created | Make sure you ran from the project root and that the script defines `handleSummary`. The `reports/` folder must exist. |
| Threshold failures | Network latency from your location may exceed 500 ms. Adjust the threshold for your environment. |
| `Cannot find module` / file not found | Run the command from the project root, using paths like `scripts/user_groups.js`. |

---

## Responsible Testing

- The default target, `test.k6.io`, is intended for practice. Keep the load modest.
- **Only run load tests against systems you own or have explicit permission to test.** Unauthorized load testing can be treated as a denial-of-service attack.

---

## Useful Resources

- [k6 Documentation](https://grafana.com/docs/k6/latest/)
- [k6 Installation Guide](https://grafana.com/docs/k6/latest/set-up/install-k6/)
- [Thresholds](https://grafana.com/docs/k6/latest/using-k6/thresholds/)
- [Checks](https://grafana.com/docs/k6/latest/using-k6/checks/)
- [Scenarios & Executors](https://grafana.com/docs/k6/latest/using-k6/scenarios/)
- [k6-reporter (HTML reports)](https://github.com/benc-uk/k6-reporter)
