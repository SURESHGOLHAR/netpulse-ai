CREATE DATABASE IF NOT EXISTS netpulse;
USE netpulse;
CREATE TABLE IF NOT EXISTS telemetry (
 timestamp DATETIME NOT NULL, cell_id VARCHAR(20) NOT NULL, city VARCHAR(30), technology VARCHAR(2),
 rsrp DOUBLE, rsrq DOUBLE, sinr DOUBLE, prb DOUBLE, latency DOUBLE, loss DOUBLE, throughput DOUBLE, handover DOUBLE, temperature DOUBLE, hour INT, fault INT, next_fault DOUBLE NULL, next_prb DOUBLE NULL, availability_pct DOUBLE, source VARCHAR(20), PRIMARY KEY(cell_id,timestamp));
-- Import telemetry.csv with MySQL Workbench Table Data Import Wizard into telemetry; map empty future labels to NULL.
SELECT city,technology,COUNT(DISTINCT cell_id) cells,AVG(availability_pct) availability,AVG(latency) latency_ms,AVG(prb) utilization FROM telemetry GROUP BY city,technology;
SELECT cell_id, AVG(prb) avg_prb, SUM(fault) fault_hours FROM telemetry GROUP BY cell_id ORDER BY fault_hours DESC;
SELECT hour, AVG(prb) utilization, AVG(throughput) throughput FROM telemetry GROUP BY hour ORDER BY hour;
SELECT city, DATE(timestamp) day, SUM(fault) fault_hours FROM telemetry GROUP BY city,DATE(timestamp) ORDER BY day;
SELECT cell_id,timestamp,prb,latency FROM telemetry WHERE prb>85 AND latency>40 ORDER BY timestamp;
