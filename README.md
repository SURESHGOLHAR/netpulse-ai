# NetPulse AI | 4G/5G network performance and predictive fault management

Open **index.html** directly in a browser. No server or account required. For the Python project, open this folder in Antigravity. The first preview uses a fixed simulated snapshot for Maharashtra. It contains no operator data or real infrastructure locations.

![NetPulse network overview](NetPulse-Overview.jpg)

## Try the dashboard

Switch between Pune, Mumbai and Nashik, change the trend metric and open any cell. Scores rank currently functioning cells for the next hour. Open a detail view to compare the prediction with the withheld outcome. Acknowledge items locally to track review, without affecting predictions. CSV exports cover the selected snapshot. Model evaluation always covers the full test period.

## Rebuild on Windows with Python 3.11 or 3.12

From the folder containing pipeline.py, run these commands in PowerShell.

```
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python pipeline.py
.\.venv\Scripts\python export.py
```

The pipeline overwrites CSVs and metrics and creates a local model bundle. The included predictions are from the earlier NetPulse simulation. Library versions can affect retraining. The export script builds data.js from the final 24 eligible snapshot hours. Refresh the browser after rebuilding. No Streamlit process is needed.

## Study design

60 synthetic cells × 720 hourly readings in September 2026. The simulator links stress to signal quality, load and fault incidence. A fault flag counts as one unavailable cell-hour. Throughput is simulated independently of an outage shutdown, so its mean includes impaired cells. PRB is physical resource block utilization. No geographic inference or actual subscriber impact can be drawn.

The random forest classifier predicts a fault at t+1 using current radio, traffic, temperature and time features. A second forest predicts next-hour load. Both exclude currently faulted cells and the last hour without a future target. Training uses September 1–20, September 21 separates training and testing, and September 22–30 supplies held-out samples for these same cells. Future labels are never inputs. The anomaly flag comes from an isolation forest. Review suggestions are heuristics, not root cause determinations.

At a 0.50 score threshold, 191 true positives, 643 false positives, 671 missed events and 9,665 true negatives give about 23% precision and 22% recall. The score is uncalibrated. Use for simulated ranking only. Validate against independent sites and operator labels before considering operational use.

## Other tools

Use analysis.sql in MySQL 8 with telemetry.csv. See measures.txt for Power BI setup. No PBIX is included.  No data is sent to an operator.
