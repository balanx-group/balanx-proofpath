"""Use in a Databricks Python notebook with its existing Spark session, or local Spark."""
import json
from partner_checks import fixture, verify_readback
from partner_exports import canonical


def evaluate(spark):
    # In-memory session views only. No SQL identifiers or data supplied by callers.
    events, records = fixture()
    tables = {}
    for name, rows, key in [('events', events, 'event_id'), ('records', records, 'evidence_key')]:
        tables[name] = spark.createDataFrame(
            [(r[key], r['scenario_id'], r['dataset_sha256'], canonical(r).decode()) for r in rows],
            'id string, scenario string, dataset string, payload string')
    result = spark.sql("""
        WITH citations AS (
          SELECT id, scenario, dataset,
            explode(from_json(get_json_object(payload, '$.selected_evidence_keys'),
                              'array<string>')) AS evidence_key
          FROM {events}
        )
        SELECT 'citation' AS kind, c.id AS id, e.id AS value FROM citations c
        LEFT JOIN {records} e ON c.evidence_key=e.id AND c.scenario=e.scenario
            AND c.dataset=e.dataset
        UNION ALL SELECT 'decision', id, payload FROM {events}
        UNION ALL SELECT 'evidence', id, payload FROM {records}
        """, **tables).collect()
    def read(kind, key):
        for item in result:
            if item.kind == kind:
                row = json.loads(item.value)
                if row[key] != item.id:
                    raise ValueError("Inconsistent identifier")
                yield row
    return verify_readback(read("decision","event_id"), read("evidence","evidence_key"),
                           [(r.id,r.value) for r in result if r.kind == "citation"])


if __name__ == '__main__':
    from pyspark.sql import SparkSession
    session = SparkSession.builder.master('local[1]').appName('ProofPath synthetic test').getOrCreate()
    try:
        print(evaluate(session))
    finally:
        session.stop()
