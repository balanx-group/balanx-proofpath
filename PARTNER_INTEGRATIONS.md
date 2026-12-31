# ProofPath partner evaluation

Run `python3 partner_exports.py export /absolute/path/to/new-export` and `python3 partner_exports.py verify /absolute/path/to/new-export`. The exporter generates exactly three files. Verification reproduces and checks all bytes. Each adapter regenerates the same data from the pinned public scenarios.

## Databricks and Apache Spark

Use a dedicated single-user test session with these files together on the Python path.
In a Databricks Python notebook run the following with the existing Spark session.

```python
from spark_evaluation import evaluate
print(evaluate(spark))
```

Local Spark uses `spark-submit spark_evaluation.py`. The evaluator creates session-only
DataFrames, expands all selected evidence keys, joins by dataset and case, and checks
all returned rows against the original reference. No tables, mounts, credentials or
warehouse creation are required by the code. Use an approved sandbox and current
funding before running hosted compute. A local Spark pass establishes SQL behavior.
A Databricks workspace execution and partner review are separate milestones.

## Neo4j

The local graph test requires Docker with the Neo4j 5.26 Community image. Run
`./check_graph.sh` in a clean checkout. The test creates an isolated disposable
container with no external network, no host mounts and no published ports. Only
the pinned public cases are eligible. Each decision cites its selected evidence
through CITES relationships matched on scenario and dataset. Readback compares
the full payloads and sorted citations. Repeating the import exercises MERGE
idempotency. The shared Aura guard supports fixed reads only.

Both engines must return 16 decisions, 60 evidence records, and 21 citations.
The checks reject altered rows, duplicate IDs, omitted links and cross-case
references. The fixture measures reproducibility on synthetic records only.
